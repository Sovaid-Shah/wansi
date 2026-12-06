from django.db.models import Exists, Min, OuterRef, Prefetch, Q
from django_filters import rest_framework as filters
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Collection, Product, Variant
from .serializers import (
    CollectionSerializer,
    ProductCardSerializer,
    ProductDetailSerializer,
)


class ProductFilter(filters.FilterSet):
    collection = filters.CharFilter(field_name="collections__slug")
    fabric = filters.CharFilter(lookup_expr="iexact")
    color = filters.CharFilter(field_name="variants__color", lookup_expr="iexact")
    size = filters.CharFilter(field_name="variants__size", lookup_expr="iexact")
    season = filters.CharFilter(lookup_expr="iexact")
    in_stock = filters.BooleanFilter(method="filter_in_stock")
    slugs = filters.CharFilter(method="filter_slugs")
    min_price = filters.NumberFilter(field_name="min_price", lookup_expr="gte")
    max_price = filters.NumberFilter(field_name="min_price", lookup_expr="lte")
    exclude = filters.CharFilter(method="filter_exclude")

    class Meta:
        model = Product
        fields = ["fabric", "season", "piece_count"]

    def filter_slugs(self, queryset, name, value):
        slugs = [s.strip() for s in value.split(",") if s.strip()]
        return queryset.filter(slug__in=slugs[:60])

    def filter_exclude(self, queryset, name, value):
        return queryset.exclude(slug=value)

    def filter_in_stock(self, queryset, name, value):
        if value:
            return queryset.filter(variants__is_active=True, variants__stock__gt=0).distinct()
        return queryset


class ProductListView(generics.ListAPIView):
    serializer_class = ProductCardSerializer
    filterset_class = ProductFilter
    search_fields = ["title", "short_description", "fabric"]
    ordering_fields = ["created_at", "title", "min_price"]
    ordering = ["-created_at"]

    def get_queryset(self):
        in_stock = Exists(
            Variant.objects.filter(product_id=OuterRef("pk"), is_active=True, stock__gt=0)
        )
        return (
            Product.objects.filter(status=Product.Status.LIVE)
            .annotate(
                in_stock=in_stock,
                min_price=Min("variants__price", filter=Q(variants__is_active=True)),
            )
            .prefetch_related(
                Prefetch("variants", queryset=Variant.objects.filter(is_active=True)),
                "images",
            )
            .distinct()
        )


class ProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return Product.objects.filter(status=Product.Status.LIVE).prefetch_related(
            "variants", "images", "collections"
        )


class CollectionListView(generics.ListAPIView):
    serializer_class = CollectionSerializer
    queryset = Collection.objects.filter(is_published=True)
    pagination_class = None


class CollectionDetailView(generics.RetrieveAPIView):
    serializer_class = CollectionSerializer
    lookup_field = "slug"
    queryset = Collection.objects.filter(is_published=True)


class CollectionProductsView(ProductListView):
    def get_queryset(self):
        slug = self.kwargs["slug"]
        return super().get_queryset().filter(collections__slug=slug)


class SearchView(APIView):
    def get(self, request):
        q = request.query_params.get("q", "").strip()
        qs = Product.objects.filter(status=Product.Status.LIVE).prefetch_related(
            "variants", "images"
        )
        if q:
            qs = qs.filter(
                Q(title__icontains=q)
                | Q(short_description__icontains=q)
                | Q(fabric__icontains=q)
                | Q(variants__color__iexact=q)
                | Q(season__iexact=q)
            ).distinct()
        ser = ProductCardSerializer(qs[:24], many=True, context={"request": request})
        return Response({"results": ser.data, "query": q})


class FacetsView(APIView):
    """Distinct filter values for a listing (optionally scoped to a collection)."""

    def get(self, request):
        variants = Variant.objects.filter(is_active=True, product__status=Product.Status.LIVE)
        products = Product.objects.filter(status=Product.Status.LIVE)
        slug = request.query_params.get("collection")
        if slug:
            variants = variants.filter(product__collections__slug=slug)
            products = products.filter(collections__slug=slug)
        colors = {}
        for name, hex_ in variants.values_list("color", "color_hex").distinct():
            if name and name not in colors:
                colors[name] = hex_ or "#000000"
        size_order = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "UNSTITCHED", "FREE"]
        sizes = sorted(
            {s for s in variants.values_list("size", flat=True) if s},
            key=lambda s: (size_order.index(s.upper()) if s.upper() in size_order else 99, s),
        )
        fabrics = sorted({f for f in products.values_list("fabric", flat=True) if f})
        pieces = sorted({p for p in products.values_list("piece_count", flat=True) if p})
        return Response(
            {
                "colors": [{"name": k, "hex": v} for k, v in sorted(colors.items())],
                "sizes": sizes,
                "fabrics": fabrics,
                "piece_counts": pieces,
            }
        )
