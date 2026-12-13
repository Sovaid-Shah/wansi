from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.core import mail
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from catalog.tests.factories import ProductFactory, VariantFactory
from orders.models import Order

User = get_user_model()


@pytest.fixture
def api():
    return APIClient()


def _checkout(api, *, email="syed@example.com", name="Syed Test", key="k1"):
    v = VariantFactory(product=ProductFactory(), stock=5, sku=f"E-{key}", price="1000.00")
    res = api.post("/api/v1/cart/", {"variant_id": v.id, "quantity": 1}, format="json")
    api.cookies["wansi_cart"] = res.cookies.get("wansi_cart").value
    return api.post(
        "/api/v1/checkout/",
        {
            "customer_name": name,
            "customer_phone": "03001234567",
            "customer_email": email,
            "address_line": "Street 1",
            "city": "Karachi",
            "payment_method": "cod",
        },
        format="json",
        HTTP_IDEMPOTENCY_KEY=key,
    )


@pytest.mark.django_db
def test_order_sends_customer_and_staff_email(api, settings, django_capture_on_commit_callbacks):
    settings.ORDER_NOTIFY_EMAILS = ["owner@wansi.pk"]
    with django_capture_on_commit_callbacks(execute=True):
        res = _checkout(api)
    assert res.status_code == 201
    number = res.json()["order_number"]
    assert len(mail.outbox) == 2
    to_customer = next(m for m in mail.outbox if m.to == ["syed@example.com"])
    assert number in to_customer.subject
    assert "PKR 1000" in to_customer.body
    assert to_customer.alternatives[0][1] == "text/html"
    assert next(m for m in mail.outbox if m.to == ["owner@wansi.pk"]).subject.startswith("New order")


@pytest.mark.django_db
def test_no_customer_email_means_staff_only(api, settings, django_capture_on_commit_callbacks):
    settings.ORDER_NOTIFY_EMAILS = []
    with django_capture_on_commit_callbacks(execute=True):
        _checkout(api, email="")
    assert mail.outbox == []


@pytest.mark.django_db
def test_html_email_escapes_customer_input(api, settings, django_capture_on_commit_callbacks):
    settings.ORDER_NOTIFY_EMAILS = []
    with django_capture_on_commit_callbacks(execute=True):
        _checkout(api, name="<script>alert(1)</script>")
    html = mail.outbox[0].alternatives[0][0]
    assert "<script>" not in html
    assert "&lt;script&gt;" in html


@pytest.mark.django_db
def test_mail_failure_does_not_fail_order(api, settings, monkeypatch, django_capture_on_commit_callbacks):
    def boom(*a, **k):
        raise OSError("smtp down")

    monkeypatch.setattr("orders.emails._send", boom)
    with django_capture_on_commit_callbacks(execute=True):
        res = _checkout(api)
    assert res.status_code == 201
    assert Order.objects.count() == 1


@pytest.mark.django_db
def test_replayed_checkout_does_not_resend(api, django_capture_on_commit_callbacks):
    with django_capture_on_commit_callbacks(execute=True):
        _checkout(api, key="same")
    with django_capture_on_commit_callbacks(execute=True):
        api.post(
            "/api/v1/checkout/",
            {"customer_name": "x", "customer_phone": "03001234567", "address_line": "y", "city": "Karachi"},
            format="json",
            HTTP_IDEMPOTENCY_KEY="same",
        )
    assert len(mail.outbox) == 1


@pytest.mark.django_db
def test_login_throttled_per_ip(api):
    codes = [api.post("/api/v1/auth/login/", {"email": f"u{i}@x.com", "password": "nope"}, format="json").status_code for i in range(11)]
    assert codes[:10] == [400] * 10
    assert codes[10] == 429


@pytest.mark.django_db
def test_login_throttled_per_account_across_ips(api):
    User.objects.create_user("v@x.com", "v@x.com", "S0me-long-pass!")
    last = None
    for i in range(11):
        last = api.post(
            "/api/v1/auth/login/", {"email": "v@x.com", "password": "wrong"}, format="json", REMOTE_ADDR=f"10.0.0.{i}"
        ).status_code
    assert last == 429


@pytest.mark.django_db
def test_register_rejects_common_password(api):
    res = api.post(
        "/api/v1/auth/register/",
        {"first_name": "A", "email": "a@x.com", "password": "password123"},
        format="json",
    )
    assert res.status_code == 400


@pytest.mark.django_db
def test_expired_token_rejected_and_deleted(api):
    user = User.objects.create_user("t@x.com", "t@x.com", "S0me-long-pass!")
    token = Token.objects.create(user=user)
    Token.objects.filter(pk=token.pk).update(created=timezone.now() - timedelta(days=31))
    api.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    assert api.get("/api/v1/auth/me/").status_code == 401
    assert not Token.objects.filter(pk=token.pk).exists()


@pytest.mark.django_db
def test_fresh_token_works(api):
    user = User.objects.create_user("t@x.com", "t@x.com", "S0me-long-pass!")
    api.credentials(HTTP_AUTHORIZATION=f"Token {Token.objects.create(user=user).key}")
    assert api.get("/api/v1/auth/me/").status_code == 200


@pytest.mark.django_db
def test_track_order_throttled(api):
    codes = [api.get("/api/v1/orders/track/", {"order_number": "WNX", "phone": "0300"}).status_code for _ in range(21)]
    assert codes[-1] == 429


@pytest.mark.django_db
def test_staff_api_requires_staff(api):
    assert api.get("/api/v1/staff/orders/").status_code in (401, 403)
    user = User.objects.create_user("c@x.com", "c@x.com", "S0me-long-pass!")
    api.force_authenticate(user)
    assert api.get("/api/v1/staff/orders/").status_code == 403


@pytest.mark.django_db
def test_change_password_flow(api):
    user = User.objects.create_user("p@x.com", "p@x.com", "Old-pass-9876!")
    old = Token.objects.create(user=user)
    api.credentials(HTTP_AUTHORIZATION=f"Token {old.key}")

    bad = api.post("/api/v1/auth/password/", {"current_password": "nope", "new_password": "Brand-new-4321!"}, format="json")
    assert bad.status_code == 400
    weak = api.post("/api/v1/auth/password/", {"current_password": "Old-pass-9876!", "new_password": "password123"}, format="json")
    assert weak.status_code == 400

    ok = api.post("/api/v1/auth/password/", {"current_password": "Old-pass-9876!", "new_password": "Brand-new-4321!"}, format="json")
    assert ok.status_code == 200
    new_key = ok.json()["token"]
    assert new_key != old.key
    user.refresh_from_db()
    assert user.check_password("Brand-new-4321!")

    api.credentials(HTTP_AUTHORIZATION=f"Token {old.key}")
    assert api.get("/api/v1/auth/me/").status_code == 401
    api.credentials(HTTP_AUTHORIZATION=f"Token {new_key}")
    assert api.get("/api/v1/auth/me/").status_code == 200


@pytest.mark.django_db
def test_change_password_requires_login(api):
    res = api.post("/api/v1/auth/password/", {"current_password": "a", "new_password": "b" * 9}, format="json")
    assert res.status_code == 401
