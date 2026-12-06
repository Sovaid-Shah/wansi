import uuid
from decimal import Decimal

from django.core.mail import send_mail
from django.db import transaction
from django.conf import settings
from rest_framework.exceptions import ValidationError

from catalog.models import Variant
from inventory.services import decrement_stock, restore_stock
from shipping.models import ShippingZone
from .models import Cart, CartItem, Order, OrderEvent, OrderItem


def get_or_create_cart(cart_key: str) -> Cart:
    cart, _ = Cart.objects.get_or_create(cart_key=cart_key)
    return cart


def add_to_cart(cart: Cart, variant_id: int, quantity: int = 1) -> CartItem:
    try:
        variant = Variant.objects.select_related("product").get(pk=variant_id, is_active=True)
    except Variant.DoesNotExist as exc:
        raise ValidationError({"variant": "Not found"}) from exc
    if variant.stock < quantity:
        raise ValidationError(
            detail="Variant unavailable"
        )
    item, created = CartItem.objects.get_or_create(
        cart=cart, variant=variant, defaults={"quantity": quantity}
    )
    if not created:
        new_qty = item.quantity + quantity
        if variant.stock < new_qty:
            raise ValidationError(detail="Variant unavailable")
        item.quantity = new_qty
        item.save(update_fields=["quantity"])
    return item


def cart_subtotal(cart: Cart) -> Decimal:
    total = Decimal("0.00")
    for item in cart.items.select_related("variant"):
        total += item.line_total()
    return total


def quote_shipping(city: str, subtotal: Decimal) -> Decimal:
    zone = ShippingZone.objects.filter(city__iexact=city, is_active=True).first()
    if not zone:
        zone = ShippingZone.objects.filter(city__iexact="Default", is_active=True).first()
    if not zone:
        return Decimal("250.00")
    return Decimal(zone.fee_for(subtotal))


def resolve_coupon(code: str, subtotal: Decimal):
    """Return (coupon, discount). Raises ValidationError with a shopper-facing message."""
    from cms.models import Coupon

    code = (code or "").strip().upper()
    if not code:
        return None, Decimal("0")
    coupon = Coupon.objects.filter(code=code).first()
    if not coupon:
        raise ValidationError(detail="That code doesn't exist.")
    ok, message = coupon.check_usable(subtotal)
    if not ok:
        raise ValidationError(detail=message)
    return coupon, coupon.discount_for(subtotal)


@transaction.atomic
def place_cod_order(*, cart: Cart, payload: dict, idempotency_key: str, user=None) -> Order:
    existing = Order.objects.filter(idempotency_key=idempotency_key).first()
    if existing:
        return existing

    items = list(cart.items.select_related("variant", "variant__product"))
    if not items:
        raise ValidationError(detail="Cart is empty")

    subtotal = Decimal("0.00")
    for item in items:
        if item.variant.stock < item.quantity or not item.variant.is_active:
            raise ValidationError(detail="Variant unavailable")
        subtotal += item.line_total()

    coupon, discount = resolve_coupon(payload.get("coupon_code", ""), subtotal)
    shipping_fee = quote_shipping(payload["city"], subtotal - discount)
    total = subtotal - discount + shipping_fee
    order_number = f"WN{uuid.uuid4().hex[:10].upper()}"

    order = Order.objects.create(
        order_number=order_number,
        user=user if (user is not None and user.is_authenticated) else None,
        idempotency_key=idempotency_key,
        payment_method=Order.PaymentMethod.COD,
        customer_name=payload["customer_name"],
        customer_phone=payload["customer_phone"],
        customer_email=payload.get("customer_email", ""),
        address_line=payload["address_line"],
        city=payload["city"],
        area=payload.get("area", ""),
        subtotal=subtotal,
        shipping_fee=shipping_fee,
        discount=discount,
        coupon_code=coupon.code if coupon else "",
        total=total,
        notes=payload.get("notes", ""),
    )

    for item in items:
        decrement_stock(item.variant_id, item.quantity)
        OrderItem.objects.create(
            order=order,
            variant=item.variant,
            title=item.variant.product.title,
            sku=item.variant.sku,
            size=item.variant.size,
            color=item.variant.color,
            unit_price=item.variant.price,
            quantity=item.quantity,
            line_total=item.line_total(),
        )

    cart.items.all().delete()
    OrderEvent.objects.create(order=order, status=Order.Status.PLACED, note="Order placed (COD)")
    if coupon:
        from django.db.models import F

        type(coupon).objects.filter(pk=coupon.pk).update(times_used=F("times_used") + 1)

    try:
        send_mail(
            subject=f"Wansi order {order.order_number}",
            message=f"Thanks {order.customer_name}. Total PKR {order.total}. COD.",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[order.customer_email] if order.customer_email else [],
            fail_silently=True,
        )
    except Exception:
        pass

    return order


STOCK_RELEASING = {Order.Status.CANCELLED, Order.Status.RETURNED}


@transaction.atomic
def set_order_status(order: Order, new_status: str, note: str = "") -> Order:
    """Move an order to a new status, logging the event and returning stock when
    an order is cancelled or returned (only once)."""
    if new_status not in Order.Status.values:
        raise ValidationError(detail="Unknown status")
    old = order.status
    if old == new_status:
        return order
    if new_status in STOCK_RELEASING and old not in STOCK_RELEASING:
        for item in order.items.all():
            restore_stock(item.variant_id, item.quantity)
    elif old in STOCK_RELEASING and new_status not in STOCK_RELEASING:
        for item in order.items.all():
            decrement_stock(item.variant_id, item.quantity)
    order.status = new_status
    order.save(update_fields=["status", "updated_at"])
    OrderEvent.objects.create(order=order, status=new_status, note=note[:255])
    return order
