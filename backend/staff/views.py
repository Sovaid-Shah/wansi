"""Staff-only API that powers the Wansi admin panel (/admin in the Next.js app)."""

from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db.models import Count, F, Max, Min, Q, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from django.utils.text import slugify
from rest_framework import filters, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Collection, Product, ProductImage, Variant
from cms.models import Campaign, Coupon, Lookbook, Page
from orders.models import Order
from orders.services import set_order_status
from shipping.models import ShippingZone

from .serializers import (
    StaffCampaignSerializer,
    StaffCollectionSerializer,
    StaffCouponSerializer,
    StaffImageSerializer,
    StaffLookbookSerializer,
    StaffOrderListSerializer,
    StaffOrderSerializer,
    StaffPageSerializer,
    StaffProductListSerializer,
    StaffProductSerializer,
    StaffShippingZoneSerializer,
    StaffVariantSerializer,
)

User = get_user_model()
REVENUE_STATUSES = [s for s in Order.Status.values if s not in ("cancelled", "returned")]


class IsStaff(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)


class StaffMixin:
    permission_classes = [IsStaff]


def _unique_slug(model, base, exclude_pk=None):
    base = slugify(base)[:200] or "item"
    slug, n = base, 2
    qs = model.objects.all()
    if exclude_pk:
        qs = qs.exclude(pk=exclude_pk)
    while qs.filter(slug=slug).exists():
        slug = f"{base}-{n}"
        n += 1
    return slug


class DashboardView(StaffMixin, APIView):
    def get(self, request):
        now = timezone.now()
        today = timezone.localdate()
        start_30 = now - timedelta(days=30)
        orders = Order.objects.all()
        revenue = orders.filter(status__in=REVENUE_STATUSES)

        def window(days):
            since = now - timedelta(days=days)
            agg = revenue.filter(created_at__gte=since).aggregate(total=Sum("total"), n=Count("id"))
            return {"revenue": str(agg["total"] or 0), "orders": agg["n"]}

        today_agg = revenue.filter(created_at__date=today).aggregate(total=Sum("total"), n=Count("id"))
        daily = (
            revenue.filter(created_at__gte=start_30)
            .annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(total=Sum("total"), n=Count("id"))
            .order_by("day")
        )
        by_day = {row["day"]: row for row in daily}
        series = []
        for i in range(29, -1, -1):
            d = today - timedelta(days=i)
            row = by_day.get(d)
            series.append(
                {"date": d.isoformat(), "revenue": str(row["total"] if row else 0), "orders": row["n"] if row else 0}
            )

        status_counts = {s: 0 for s in Order.Status.values}
        for row in orders.values("status").annotate(n=Count("id")):
            status_counts[row["status"]] = row["n"]

        threshold = getattr(settings, "LOW_STOCK_THRESHOLD", 3)
        low = (
            Variant.objects.filter(is_active=True, stock__lte=threshold, product__status=Product.Status.LIVE)
            .select_related("product")
            .order_by("stock")[:8]
        )
        top = (
            Order.objects.filter(status__in=REVENUE_STATUSES, created_at__gte=start_30)
            .values("items__title")
            .annotate(units=Sum("items__quantity"), sales=Sum("items__line_total"))
            .exclude(items__title=None)
            .order_by("-units")[:5]
        )
        recent = orders.annotate(item_count=Sum("items__quantity")).order_by("-created_at")[:6]
        aov_agg = revenue.filter(created_at__gte=start_30).aggregate(total=Sum("total"), n=Count("id"))
        aov = (aov_agg["total"] / aov_agg["n"]) if aov_agg["n"] else Decimal("0")

        return Response(
            {
                "today": {"revenue": str(today_agg["total"] or 0), "orders": today_agg["n"]},
                "last_7": window(7),
                "last_30": window(30),
                "aov_30": str(round(aov)),
                "to_fulfil": status_counts["placed"] + status_counts["confirmed"] + status_counts["packed"],
                "status_counts": status_counts,
                "series": series,
                "low_stock": [
                    {
                        "id": v.id,
                        "sku": v.sku,
                        "product_id": v.product_id,
                        "title": v.product.title,
                        "size": v.size,
                        "color": v.color,
                        "stock": v.stock,
                    }
                    for v in low
                ],
                "top_products": [
                    {"title": t["items__title"], "units": t["units"], "sales": str(t["sales"] or 0)} for t in top
                ],
                "recent_orders": StaffOrderListSerializer(recent, many=True).data,
                "counts": {
                    "products_live": Product.objects.filter(status=Product.Status.LIVE).count(),
                    "products_draft": Product.objects.filter(status=Product.Status.DRAFT).count(),
                    "customers": User.objects.filter(is_staff=False).count(),
                },
            }
        )


class OrderViewSet(StaffMixin, viewsets.ModelViewSet):
    http_method_names = ["get", "patch", "post", "head", "options"]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["order_number", "customer_name", "customer_phone", "customer_email", "tracking_number", "city"]
    ordering_fields = ["created_at", "total"]
    ordering = ["-created_at"]
    lookup_field = "order_number"

    def get_queryset(self):
        qs = Order.objects.all()
        if self.action == "list":
            qs = qs.annotate(item_count=Sum("items__quantity"))
            st = self.request.query_params.get("status")
            if st:
                qs = qs.filter(status=st)
            city = self.request.query_params.get("city")
            if city:
                qs = qs.filter(city__iexact=city)
        else:
            qs = qs.select_related("user").prefetch_related("items__variant__product__images", "events")
        return qs

    def get_serializer_class(self):
        return StaffOrderListSerializer if self.action == "list" else StaffOrderSerializer

    def create(self, request, *args, **kwargs):
        return Response(status=status.HTTP_405_METHOD_NOT_ALLOWED)

    @action(detail=True, methods=["post"], url_path="status")
    def set_status(self, request, order_number=None):
        order = self.get_object()
        set_order_status(order, request.data.get("status", ""), request.data.get("note", ""))
        order.refresh_from_db()
        return Response(StaffOrderSerializer(order).data)


class ProductViewSet(StaffMixin, viewsets.ModelViewSet):
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["title", "slug", "fabric", "variants__sku"]
    ordering_fields = ["updated_at", "title", "total_stock", "min_price"]
    ordering = ["-updated_at"]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        qs = Product.objects.all()
        if self.action == "list":
            qs = (
                qs.annotate(
                    total_stock=Sum("variants__stock", filter=Q(variants__is_active=True)),
                    min_price=Min("variants__price"),
                    variant_count=Count("variants", distinct=True),
                )
                .prefetch_related("images", "collections")
            )
            st = self.request.query_params.get("status")
            if st:
                qs = qs.filter(status=st)
            col = self.request.query_params.get("collection")
            if col:
                qs = qs.filter(collections__id=col)
            return qs.distinct()
        return qs.prefetch_related("variants", "images", "collections")

    def get_serializer_class(self):
        return StaffProductListSerializer if self.action == "list" else StaffProductSerializer

    def perform_create(self, serializer):
        data = serializer.validated_data
        slug = data.get("slug") or _unique_slug(Product, data["title"])
        serializer.save(slug=slug)

    def perform_update(self, serializer):
        if "slug" in serializer.validated_data and not serializer.validated_data["slug"]:
            serializer.validated_data["slug"] = _unique_slug(
                Product, serializer.validated_data.get("title", serializer.instance.title), serializer.instance.pk
            )
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        product = self.get_object()
        if Order.objects.filter(items__variant__product=product).exists():
            # Ordered products are archived, not deleted, so order history stays intact.
            product.status = Product.Status.HIDDEN
            product.save(update_fields=["status", "updated_at"])
            return Response({"archived": True}, status=status.HTTP_200_OK)
        product.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"], parser_classes=[MultiPartParser, FormParser])
    def images(self, request, pk=None):
        product = self.get_object()
        files = request.FILES.getlist("images") or request.FILES.getlist("image")
        if not files:
            return Response(
                {"error": {"code": "no_file", "message": "Choose at least one image.", "fields": {}}},
                status=400,
            )
        has_primary = product.images.filter(is_primary=True).exists()
        start = product.images.count()
        for i, f in enumerate(files):
            ProductImage.objects.create(
                product=product,
                image=f,
                alt=request.data.get("alt") or product.title,
                sort_order=start + i,
                is_primary=not has_primary and i == 0,
            )
        product.refresh_from_db()
        return Response(StaffProductSerializer(product).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def duplicate(self, request, pk=None):
        src = self.get_object()
        collections = list(src.collections.all())
        variants = list(src.variants.all())
        src.pk = None
        src.id = None
        src.title = f"{src.title} (copy)"
        src.slug = _unique_slug(Product, src.title)
        src.status = Product.Status.DRAFT
        src.save()
        src.collections.set(collections)
        for v in variants:
            v.pk = None
            v.id = None
            v.product = src
            v.sku = f"{v.sku}-C{src.id}"[:64]
            v.save()
        return Response(StaffProductSerializer(src).data, status=status.HTTP_201_CREATED)


class ProductImageViewSet(StaffMixin, viewsets.ModelViewSet):
    serializer_class = StaffImageSerializer
    queryset = ProductImage.objects.all()
    http_method_names = ["patch", "delete", "head", "options"]

    def perform_update(self, serializer):
        img = serializer.save()
        if img.is_primary:
            ProductImage.objects.filter(product=img.product).exclude(pk=img.pk).update(is_primary=False)

    def perform_destroy(self, instance):
        product, was_primary = instance.product, instance.is_primary
        instance.delete()
        if was_primary:
            nxt = product.images.first()
            if nxt:
                nxt.is_primary = True
                nxt.save(update_fields=["is_primary"])


class VariantViewSet(StaffMixin, viewsets.ModelViewSet):
    serializer_class = StaffVariantSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["sku", "product__title", "color", "size"]
    ordering_fields = ["stock", "sku", "price"]
    ordering = ["stock", "sku"]

    def get_queryset(self):
        qs = Variant.objects.select_related("product")
        if self.request.query_params.get("low") == "1":
            qs = qs.filter(is_active=True, stock__lte=getattr(settings, "LOW_STOCK_THRESHOLD", 3))
        if self.request.query_params.get("product"):
            qs = qs.filter(product_id=self.request.query_params["product"])
        return qs

    def destroy(self, request, *args, **kwargs):
        variant = self.get_object()
        if variant.orderitem_set.exists():
            variant.is_active = False
            variant.save(update_fields=["is_active"])
            return Response({"deactivated": True})
        variant.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def adjust(self, request, pk=None):
        """Add or remove stock by a delta: {"delta": -2}."""
        try:
            delta = int(request.data.get("delta", 0))
        except (TypeError, ValueError):
            delta = 0
        Variant.objects.filter(pk=pk).update(stock=F("stock") + delta)
        v = Variant.objects.select_related("product").get(pk=pk)
        if v.stock < 0:
            v.stock = 0
            v.save(update_fields=["stock"])
        return Response(StaffVariantSerializer(v).data)


class CollectionViewSet(StaffMixin, viewsets.ModelViewSet):
    serializer_class = StaffCollectionSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    pagination_class = None

    def get_queryset(self):
        return Collection.objects.annotate(product_count=Count("products", distinct=True)).order_by(
            "sort_order", "title"
        )

    def perform_create(self, serializer):
        serializer.save(slug=serializer.validated_data.get("slug") or _unique_slug(Collection, serializer.validated_data["title"]))


class CustomersView(StaffMixin, APIView):
    """COD shoppers often check out as guests, so customers are grouped by phone."""

    def get(self, request):
        q = request.query_params.get("q", "").strip()
        qs = Order.objects.exclude(status__in=["cancelled"])
        if q:
            qs = qs.filter(
                Q(customer_name__icontains=q) | Q(customer_phone__icontains=q) | Q(customer_email__icontains=q)
            )
        rows = (
            qs.values("customer_phone")
            .annotate(
                name=Max("customer_name"),
                email=Max("customer_email"),
                city=Max("city"),
                orders=Count("id"),
                spent=Sum("total"),
                last_order=Max("created_at"),
                registered=Max("user"),
            )
            .order_by("-last_order")[:200]
        )
        data = [
            {
                "phone": r["customer_phone"],
                "name": r["name"],
                "email": r["email"],
                "city": r["city"],
                "orders": r["orders"],
                "spent": str(r["spent"] or 0),
                "last_order": r["last_order"],
                "registered": bool(r["registered"]),
            }
            for r in rows
        ]
        accounts = User.objects.filter(is_staff=False).count()
        return Response({"results": data, "accounts": accounts})


class CustomerOrdersView(StaffMixin, APIView):
    def get(self, request):
        phone = request.query_params.get("phone", "")
        qs = Order.objects.filter(customer_phone=phone).annotate(item_count=Sum("items__quantity"))
        return Response(StaffOrderListSerializer(qs.order_by("-created_at"), many=True).data)


class CouponViewSet(StaffMixin, viewsets.ModelViewSet):
    serializer_class = StaffCouponSerializer
    queryset = Coupon.objects.order_by("-id")
    pagination_class = None


class ShippingZoneViewSet(StaffMixin, viewsets.ModelViewSet):
    serializer_class = StaffShippingZoneSerializer
    queryset = ShippingZone.objects.all()
    pagination_class = None


class CampaignViewSet(StaffMixin, viewsets.ModelViewSet):
    serializer_class = StaffCampaignSerializer
    queryset = Campaign.objects.all()
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    pagination_class = None

    def perform_create(self, serializer):
        serializer.save(slug=serializer.validated_data.get("slug") or _unique_slug(Campaign, serializer.validated_data["title"]))


class PageViewSet(StaffMixin, viewsets.ModelViewSet):
    serializer_class = StaffPageSerializer
    queryset = Page.objects.order_by("title")
    pagination_class = None


class LookbookViewSet(StaffMixin, viewsets.ModelViewSet):
    serializer_class = StaffLookbookSerializer
    queryset = Lookbook.objects.order_by("-created_at")
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    pagination_class = None
