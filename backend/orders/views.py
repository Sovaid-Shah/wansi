import uuid

from django.conf import settings
from rest_framework import status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import CartItem, Order
from .serializers import (
    AddCartItemSerializer,
    CartSerializer,
    CheckoutSerializer,
    OrderSerializer,
)
from .services import (
    add_to_cart,
    cart_subtotal,
    get_or_create_cart,
    place_cod_order,
    quote_shipping,
    resolve_coupon,
)


CART_COOKIE = "wansi_cart"


def _cart_key_from_request(request):
    return request.COOKIES.get(CART_COOKIE) or request.headers.get("X-Cart-Key")


def _set_cart_cookie(response, cart):
    # The cart key is a bearer secret for the cart: keep it away from page scripts.
    response.set_cookie(
        CART_COOKIE, cart.cart_key, max_age=60 * 60 * 24 * 30, samesite="Lax", httponly=True, secure=not settings.DEBUG
    )


class CartView(APIView):
    def get(self, request):
        key = _cart_key_from_request(request) or str(uuid.uuid4())
        cart = get_or_create_cart(key)
        response = Response(CartSerializer(cart).data)
        _set_cart_cookie(response, cart)
        return response

    def post(self, request):
        key = _cart_key_from_request(request) or str(uuid.uuid4())
        cart = get_or_create_cart(key)
        ser = AddCartItemSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        add_to_cart(cart, ser.validated_data["variant_id"], ser.validated_data["quantity"])
        response = Response(CartSerializer(cart).data, status=status.HTTP_201_CREATED)
        _set_cart_cookie(response, cart)
        return response


class CartItemDetailView(APIView):
    def patch(self, request, item_id):
        key = _cart_key_from_request(request)
        if not key:
            return Response(
                {"error": {"code": "no_cart", "message": "No cart", "fields": {}}},
                status=400,
            )
        cart = get_or_create_cart(key)
        try:
            item = cart.items.get(pk=item_id)
        except CartItem.DoesNotExist:
            return Response(
                {"error": {"code": "not_found", "message": "Item not found", "fields": {}}},
                status=404,
            )
        qty = int(request.data.get("quantity", item.quantity))
        if qty <= 0:
            item.delete()
        else:
            if item.variant.stock < qty:
                return Response(
                    {
                        "error": {
                            "code": "out_of_stock",
                            "message": "Variant unavailable",
                            "fields": {},
                        }
                    },
                    status=400,
                )
            item.quantity = qty
            item.save(update_fields=["quantity"])
        return Response(CartSerializer(cart).data)

    def delete(self, request, item_id):
        key = _cart_key_from_request(request)
        cart = get_or_create_cart(key or str(uuid.uuid4()))
        cart.items.filter(pk=item_id).delete()
        return Response(CartSerializer(cart).data)


class CheckoutView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "checkout"

    def post(self, request):
        key = _cart_key_from_request(request)
        if not key:
            return Response(
                {"error": {"code": "no_cart", "message": "No cart", "fields": {}}},
                status=400,
            )
        cart = get_or_create_cart(key)
        ser = CheckoutSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        if ser.validated_data.get("payment_method") == "prepaid":
            return Response(
                {
                    "error": {
                        "code": "prepaid_stub",
                        "message": "Prepaid coming soon. Use COD.",
                        "fields": {},
                    }
                },
                status=400,
            )
        idem = request.headers.get("Idempotency-Key") or str(uuid.uuid4())
        order = place_cod_order(
            cart=cart, payload=ser.validated_data, idempotency_key=idem, user=request.user
        )
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderDetailView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "order_detail"

    def get(self, request, order_number):
        try:
            order = Order.objects.prefetch_related(
                "items__variant__product__images", "events"
            ).get(order_number=order_number.upper())
        except Order.DoesNotExist:
            return Response(
                {"error": {"code": "not_found", "message": "Order not found", "fields": {}}},
                status=404,
            )
        return Response(OrderSerializer(order).data)


class ShippingQuoteView(APIView):
    def get(self, request):
        city = request.query_params.get("city", "Default")
        key = _cart_key_from_request(request)
        subtotal = cart_subtotal(get_or_create_cart(key)) if key else 0
        discount = 0
        code = request.query_params.get("coupon", "")
        if code and subtotal:
            try:
                _, discount = resolve_coupon(code, subtotal)
            except Exception:
                discount = 0
        fee = quote_shipping(city, subtotal - discount)
        return Response(
            {
                "city": city,
                "shipping_fee": str(fee),
                "subtotal": str(subtotal),
                "discount": str(discount),
                "total": str(subtotal - discount + fee),
            }
        )


class CouponCheckView(APIView):
    """POST {code} → discount against the current cart subtotal."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "coupon"

    def post(self, request):
        key = _cart_key_from_request(request)
        subtotal = cart_subtotal(get_or_create_cart(key)) if key else 0
        coupon, discount = resolve_coupon(request.data.get("code", ""), subtotal)
        if not coupon:
            return Response(
                {"error": {"code": "invalid", "message": "Enter a code", "fields": {}}}, status=400
            )
        return Response({"code": coupon.code, "discount": str(discount), "subtotal": str(subtotal)})


class TrackOrderView(APIView):
    """Public lookup: order number + the phone used at checkout."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "track"

    def get(self, request):
        number = request.query_params.get("order_number", "").strip().upper()
        phone = "".join(ch for ch in request.query_params.get("phone", "") if ch.isdigit())
        order = (
            Order.objects.prefetch_related("items__variant__product__images", "events")
            .filter(order_number=number)
            .first()
        )
        stored = "".join(ch for ch in (order.customer_phone if order else "") if ch.isdigit())
        if not order or not phone or stored[-10:] != phone[-10:]:
            return Response(
                {
                    "error": {
                        "code": "not_found",
                        "message": "We couldn't find an order with that number and phone.",
                        "fields": {},
                    }
                },
                status=404,
            )
        return Response(OrderSerializer(order).data)
