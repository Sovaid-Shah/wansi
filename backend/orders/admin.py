from django.contrib import admin

from .models import Cart, CartItem, Order, OrderEvent, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("title", "sku", "size", "color", "unit_price", "quantity", "line_total")


class OrderEventInline(admin.TabularInline):
    model = OrderEvent
    extra = 0
    readonly_fields = ("status", "note", "created_at")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "order_number",
        "status",
        "payment_method",
        "customer_name",
        "city",
        "total",
        "created_at",
    )
    list_filter = ("status", "payment_method", "city")
    search_fields = ("order_number", "customer_name", "customer_phone", "tracking_number")
    inlines = [OrderItemInline, OrderEventInline]
    readonly_fields = (
        "order_number",
        "idempotency_key",
        "subtotal",
        "discount",
        "coupon_code",
        "shipping_fee",
        "total",
    )


class CartItemInline(admin.TabularInline):
    model = CartItem
    extra = 0


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ("cart_key", "updated_at")
    inlines = [CartItemInline]
