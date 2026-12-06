from rest_framework import serializers

from .models import Cart, CartItem, Order, OrderEvent, OrderItem


class CartItemSerializer(serializers.ModelSerializer):
    variant_id = serializers.IntegerField(source="variant.id")
    title = serializers.CharField(source="variant.product.title", read_only=True)
    sku = serializers.CharField(source="variant.sku", read_only=True)
    size = serializers.CharField(source="variant.size", read_only=True)
    color = serializers.CharField(source="variant.color", read_only=True)
    price = serializers.DecimalField(
        source="variant.price", max_digits=10, decimal_places=2, read_only=True
    )
    line_total = serializers.SerializerMethodField()
    stock = serializers.IntegerField(source="variant.stock", read_only=True)
    product_slug = serializers.CharField(source="variant.product.slug", read_only=True)
    image = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = (
            "id",
            "variant_id",
            "product_slug",
            "image",
            "title",
            "sku",
            "size",
            "color",
            "price",
            "quantity",
            "line_total",
            "stock",
        )

    def get_line_total(self, obj):
        return str(obj.line_total())

    def get_image(self, obj):
        images = list(obj.variant.product.images.all())
        img = next((i for i in images if i.is_primary), None) or (images[0] if images else None)
        return img.image.url if img and img.image else None


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    subtotal = serializers.SerializerMethodField()
    count = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ("cart_key", "items", "subtotal", "count")

    def get_count(self, obj):
        return sum(i.quantity for i in obj.items.all())

    def get_subtotal(self, obj):
        from .services import cart_subtotal

        return str(cart_subtotal(obj))


class AddCartItemSerializer(serializers.Serializer):
    variant_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1, default=1)


class CheckoutSerializer(serializers.Serializer):
    customer_name = serializers.CharField(max_length=120)
    customer_phone = serializers.CharField(max_length=30)
    customer_email = serializers.EmailField(required=False, allow_blank=True)
    address_line = serializers.CharField(max_length=255)
    city = serializers.CharField(max_length=100)
    area = serializers.CharField(max_length=100, required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)
    coupon_code = serializers.CharField(max_length=40, required=False, allow_blank=True)
    payment_method = serializers.ChoiceField(choices=["cod", "prepaid"], default="cod")


class OrderItemSerializer(serializers.ModelSerializer):
    product_slug = serializers.CharField(source="variant.product.slug", read_only=True)
    image = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = (
            "id",
            "product_slug",
            "image",
            "title",
            "sku",
            "size",
            "color",
            "unit_price",
            "quantity",
            "line_total",
        )

    def get_image(self, obj):
        images = list(obj.variant.product.images.all())
        img = next((i for i in images if i.is_primary), None) or (images[0] if images else None)
        return img.image.url if img and img.image else None


class OrderEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderEvent
        fields = ("status", "note", "created_at")


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    events = OrderEventSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = (
            "order_number",
            "status",
            "payment_method",
            "customer_name",
            "customer_phone",
            "customer_email",
            "address_line",
            "city",
            "area",
            "subtotal",
            "shipping_fee",
            "discount",
            "coupon_code",
            "total",
            "tracking_number",
            "courier",
            "items",
            "events",
            "created_at",
        )
