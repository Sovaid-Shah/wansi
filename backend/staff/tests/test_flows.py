import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from catalog.tests.factories import ProductFactory, VariantFactory
from cms.models import Coupon
from orders.models import Order


@pytest.fixture
def api():
    return APIClient()


def _cart_with(api, variant, qty=1):
    res = api.post("/api/v1/cart/", {"variant_id": variant.id, "quantity": qty}, format="json")
    api.cookies["wansi_cart"] = res.cookies.get("wansi_cart").value
    return res


PAYLOAD = {
    "customer_name": "Ayesha",
    "customer_phone": "0300-1234567",
    "address_line": "Street 1",
    "city": "Karachi",
    "payment_method": "cod",
}


@pytest.mark.django_db
def test_register_login_and_my_orders(api):
    res = api.post(
        "/api/v1/auth/register/",
        {"first_name": "Ayesha", "email": "a@example.com", "password": "strongpass1"},
        format="json",
    )
    assert res.status_code == 201
    token = res.data["token"]
    api.credentials(HTTP_AUTHORIZATION=f"Token {token}")
    v = VariantFactory(product=ProductFactory(), stock=4, sku="ACC-1", price="2000.00")
    _cart_with(api, v)
    out = api.post("/api/v1/checkout/", PAYLOAD, format="json", HTTP_IDEMPOTENCY_KEY="acc-1")
    assert out.status_code == 201
    mine = api.get("/api/v1/account/orders/")
    assert mine.data["results"][0]["order_number"] == out.data["order_number"]
    login = APIClient().post(
        "/api/v1/auth/login/", {"email": "a@example.com", "password": "strongpass1"}, format="json"
    )
    assert login.status_code == 200 and login.data["user"]["is_staff"] is False


@pytest.mark.django_db
def test_coupon_applies_discount(api):
    Coupon.objects.create(code="welcome10", percent_off=10, min_subtotal=1000)
    v = VariantFactory(product=ProductFactory(), stock=4, sku="CP-1", price="4000.00")
    _cart_with(api, v)
    check = api.post("/api/v1/coupons/check/", {"code": "WELCOME10"}, format="json")
    assert check.status_code == 200 and check.data["discount"] == "400"
    out = api.post(
        "/api/v1/checkout/", {**PAYLOAD, "coupon_code": "welcome10"}, format="json", HTTP_IDEMPOTENCY_KEY="cp-1"
    )
    assert out.status_code == 201
    order = Order.objects.get(order_number=out.data["order_number"])
    assert order.discount == 400 and order.coupon_code == "WELCOME10"
    assert Coupon.objects.get(code="WELCOME10").times_used == 1


@pytest.mark.django_db
def test_track_order_requires_matching_phone(api):
    v = VariantFactory(product=ProductFactory(), stock=4, sku="TR-1")
    _cart_with(api, v)
    number = api.post("/api/v1/checkout/", PAYLOAD, format="json", HTTP_IDEMPOTENCY_KEY="tr-1").data["order_number"]
    ok = APIClient().get("/api/v1/orders/track/", {"order_number": number, "phone": "03001234567"})
    assert ok.status_code == 200 and ok.data["events"][0]["status"] == "placed"
    bad = APIClient().get("/api/v1/orders/track/", {"order_number": number, "phone": "03119999999"})
    assert bad.status_code == 404


@pytest.mark.django_db
def test_staff_api_requires_staff_and_cancel_restores_stock(api):
    assert api.get("/api/v1/staff/dashboard/").status_code in (401, 403)
    User = get_user_model()
    User.objects.create_superuser("boss", "boss@example.com", "pass12345")
    token = APIClient().post(
        "/api/v1/auth/login/", {"email": "boss", "password": "pass12345"}, format="json"
    ).data["token"]
    staff = APIClient()
    staff.credentials(HTTP_AUTHORIZATION=f"Token {token}")
    assert staff.get("/api/v1/staff/dashboard/").status_code == 200

    v = VariantFactory(product=ProductFactory(), stock=5, sku="ST-1")
    _cart_with(api, v, qty=2)
    number = api.post("/api/v1/checkout/", PAYLOAD, format="json", HTTP_IDEMPOTENCY_KEY="st-1").data["order_number"]
    v.refresh_from_db()
    assert v.stock == 3
    res = staff.post(f"/api/v1/staff/orders/{number}/status/", {"status": "cancelled"}, format="json")
    assert res.status_code == 200 and res.data["status"] == "cancelled"
    v.refresh_from_db()
    assert v.stock == 5
