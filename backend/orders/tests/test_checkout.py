import pytest
from rest_framework.test import APIClient

from catalog.tests.factories import ProductFactory, VariantFactory
from orders.models import Order


@pytest.fixture
def api():
    return APIClient()


@pytest.mark.django_db
def test_add_to_cart_rejects_out_of_stock(api):
    p = ProductFactory()
    v = VariantFactory(product=p, stock=0, sku="OOS-1")
    res = api.post("/api/v1/cart/", {"variant_id": v.id, "quantity": 1}, format="json")
    assert res.status_code == 400


@pytest.mark.django_db
def test_cod_checkout_and_stock_decrement(api):
    p = ProductFactory()
    v = VariantFactory(product=p, stock=5, sku="COD-1", price="1000.00")
    res = api.post("/api/v1/cart/", {"variant_id": v.id, "quantity": 2}, format="json")
    assert res.status_code == 201
    cart_key = res.cookies.get("wansi_cart").value
    api.cookies["wansi_cart"] = cart_key
    checkout = api.post(
        "/api/v1/checkout/",
        {
            "customer_name": "Syed Test",
            "customer_phone": "03001234567",
            "customer_email": "syed@example.com",
            "address_line": "Street 1",
            "city": "Karachi",
            "payment_method": "cod",
        },
        format="json",
        HTTP_IDEMPOTENCY_KEY="key-1",
    )
    assert checkout.status_code == 201
    assert checkout.data["order_number"]
    v.refresh_from_db()
    assert v.stock == 3


@pytest.mark.django_db
def test_idempotent_order(api):
    p = ProductFactory()
    v = VariantFactory(product=p, stock=5, sku="IDEM-1")
    res = api.post("/api/v1/cart/", {"variant_id": v.id, "quantity": 1}, format="json")
    api.cookies["wansi_cart"] = res.cookies.get("wansi_cart").value
    payload = {
        "customer_name": "Syed",
        "customer_phone": "03001112233",
        "address_line": "A",
        "city": "Lahore",
        "payment_method": "cod",
    }
    a = api.post("/api/v1/checkout/", payload, format="json", HTTP_IDEMPOTENCY_KEY="same-key")
    # cart empty after first — second call with same key should return same order
    # refill cart for second attempt path: service returns existing before cart check when key matches
    b = api.post("/api/v1/checkout/", payload, format="json", HTTP_IDEMPOTENCY_KEY="same-key")
    assert a.status_code == 201
    assert b.status_code == 201
    assert a.data["order_number"] == b.data["order_number"]
    assert Order.objects.count() == 1
