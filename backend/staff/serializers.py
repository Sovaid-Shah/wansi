from django.contrib.auth import get_user_model
from rest_framework import serializers

from catalog.models import Collection, Product, ProductImage, Variant
from cms.models import Campaign, Coupon, Lookbook, Page
from orders.models import Order
from orders.serializers import OrderEventSerializer, OrderItemSerializer
from shipping.models import ShippingZone

User = get_user_model()


class StaffVariantSerializer(serializers.ModelSerializer):
    product_title = serializers.CharField(source="product.title", read_only=True)
    product_id = serializers.IntegerField(source="product.id", read_only=True)

    class Meta:
        model = Variant
        fields = (
            "id",
            "product",
            "product_id",
            "product_title",
            "sku",
            "size",
            "color",
            "color_hex",
            "price",
            "compare_at_price",
            "stock",
            "is_active",
        )
        extra_kwargs = {"product": {"write_only": True}}


class StaffImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ("id", "image", "alt", "sort_order", "is_primary")


class StaffProductListSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()
    total_stock = serializers.IntegerField(read_only=True)
    min_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    variant_count = serializers.IntegerField(read_only=True)
    collections = serializers.SlugRelatedField(many=True, read_only=True, slug_field="title")

    class Meta:
        model = Product
        fields = (
            "id",
            "title",
            "slug",
            "status",
            "fabric",
            "season",
            "piece_count",
            "is_featured",
            "image",
            "total_stock",
            "min_price",
            "variant_count",
            "collections",
            "updated_at",
        )

    def get_image(self, obj):
        images = list(obj.images.all())
        img = next((i for i in images if i.is_primary), None) or (images[0] if images else None)
        return img.image.url if img and img.image else None


class StaffProductSerializer(serializers.ModelSerializer):
    variants = StaffVariantSerializer(many=True, read_only=True)
    images = StaffImageSerializer(many=True, read_only=True)
    collections = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Collection.objects.all(), required=False
    )
    slug = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = Product
        fields = (
            "id",
            "title",
            "slug",
            "status",
            "short_description",
            "description",
            "fabric",
            "piece_count",
            "season",
            "occasion",
            "silhouette",
            "seo_title",
            "seo_description",
            "collections",
            "is_featured",
            "variants",
            "images",
            "created_at",
            "updated_at",
        )

    def validate_slug(self, value):
        if value:
            qs = Product.objects.filter(slug=value)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError("Another product already uses this URL slug.")
        return value


class StaffCollectionSerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True)
    slug = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = Collection
        fields = (
            "id",
            "title",
            "slug",
            "intro",
            "description",
            "seo_title",
            "seo_description",
            "hero_image",
            "is_published",
            "sort_order",
            "product_count",
        )


class StaffOrderListSerializer(serializers.ModelSerializer):
    item_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Order
        fields = (
            "id",
            "order_number",
            "status",
            "payment_method",
            "customer_name",
            "customer_phone",
            "city",
            "total",
            "item_count",
            "created_at",
        )


class StaffOrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    events = OrderEventSerializer(many=True, read_only=True)
    account_email = serializers.EmailField(source="user.email", read_only=True, default=None)

    class Meta:
        model = Order
        fields = (
            "id",
            "order_number",
            "status",
            "payment_method",
            "customer_name",
            "customer_phone",
            "customer_email",
            "account_email",
            "address_line",
            "city",
            "area",
            "subtotal",
            "discount",
            "coupon_code",
            "shipping_fee",
            "total",
            "tracking_number",
            "courier",
            "notes",
            "items",
            "events",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "order_number",
            "status",
            "payment_method",
            "subtotal",
            "discount",
            "coupon_code",
            "shipping_fee",
            "total",
        )


class StaffCouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = (
            "id",
            "code",
            "percent_off",
            "amount_off",
            "min_subtotal",
            "usage_limit",
            "times_used",
            "is_active",
            "starts_at",
            "ends_at",
        )
        read_only_fields = ("times_used",)

    def validate(self, attrs):
        pct = attrs.get("percent_off", getattr(self.instance, "percent_off", None))
        amt = attrs.get("amount_off", getattr(self.instance, "amount_off", None))
        if not pct and not amt:
            raise serializers.ValidationError("Set either a percentage or a fixed amount.")
        if pct and amt:
            raise serializers.ValidationError("Use a percentage or a fixed amount, not both.")
        if pct and pct > 90:
            raise serializers.ValidationError("Percentage discounts are capped at 90%.")
        return attrs


class StaffShippingZoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingZone
        fields = ("id", "name", "city", "fee", "free_over", "is_active")


class StaffCampaignSerializer(serializers.ModelSerializer):
    class Meta:
        model = Campaign
        fields = (
            "id",
            "title",
            "slug",
            "headline",
            "support_line",
            "cta_label",
            "cta_href",
            "image",
            "is_active",
            "sort_order",
        )


class StaffPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Page
        fields = ("id", "title", "slug", "body", "seo_title", "seo_description", "is_published", "updated_at")


class StaffLookbookSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lookbook
        fields = ("id", "title", "slug", "body", "cover_image", "is_published", "product_slugs", "created_at")
