import re
import time

import pytest
from django.contrib.auth import get_user_model
from django.core import mail
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from catalog.tests.factories import ProductFactory, VariantFactory
from cms.models import Subscriber
from orders.models import Order

User = get_user_model()
PW = "Old-pass-9876!"
NEW_PW = "Brand-new-4321!"


@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def user():
    return User.objects.create_user("ayesha@example.com", "ayesha@example.com", PW, first_name="Ayesha")


def _signed_in(api, user):
    key = Token.objects.create(user=user).key
    api.credentials(HTTP_AUTHORIZATION=f"Token {key}")
    return key


def _link_params(body):
    m = re.search(r"uid=([^&\s]+)&token=([^\s]+)", body)
    return m.group(1), m.group(2)


# ------------------------------- forgot / reset -------------------------------


@pytest.mark.django_db
def test_forgot_sends_link_for_known_email(api, user):
    res = api.post("/api/v1/auth/password/forgot/", {"email": "Ayesha@Example.com"}, format="json")
    assert res.status_code == 200
    assert len(mail.outbox) == 1
    assert mail.outbox[0].to == ["ayesha@example.com"]
    assert "/reset-password?uid=" in mail.outbox[0].body
    assert mail.outbox[0].alternatives[0][1] == "text/html"


@pytest.mark.django_db
def test_forgot_response_identical_for_unknown_email(api, user):
    known = api.post("/api/v1/auth/password/forgot/", {"email": "ayesha@example.com"}, format="json")
    mail.outbox.clear()
    unknown = api.post("/api/v1/auth/password/forgot/", {"email": "nobody@example.com"}, format="json")
    assert unknown.status_code == known.status_code == 200
    assert unknown.json() == known.json()
    assert mail.outbox == []


@pytest.mark.django_db
def test_forgot_skips_inactive_user(api, user):
    user.is_active = False
    user.save()
    api.post("/api/v1/auth/password/forgot/", {"email": "ayesha@example.com"}, format="json")
    assert mail.outbox == []


@pytest.mark.django_db
def test_forgot_limited_per_address_even_across_ips(api, user):
    codes = [
        api.post("/api/v1/auth/password/forgot/", {"email": "ayesha@example.com"}, format="json", REMOTE_ADDR=f"10.1.0.{i}").status_code
        for i in range(4)
    ]
    assert codes == [200, 200, 200, 429]
    assert len(mail.outbox) == 3


@pytest.mark.django_db
def test_forgot_rejects_malformed_email(api):
    assert api.post("/api/v1/auth/password/forgot/", {"email": "not-an-email"}, format="json").status_code == 400


@pytest.mark.django_db
def test_reset_full_flow_signs_out_everywhere(api, user):
    old_key = _signed_in(api, user)
    api.credentials()
    api.post("/api/v1/auth/password/forgot/", {"email": user.email}, format="json")
    uid, token = _link_params(mail.outbox[0].body)
    mail.outbox.clear()

    res = api.post("/api/v1/auth/password/reset/", {"uid": uid, "token": token, "new_password": NEW_PW}, format="json")
    assert res.status_code == 200
    user.refresh_from_db()
    assert user.check_password(NEW_PW)
    assert not Token.objects.filter(key=old_key).exists()
    assert "password was changed" in mail.outbox[0].subject
    login = api.post("/api/v1/auth/login/", {"email": user.email, "password": NEW_PW}, format="json")
    assert login.status_code == 200


@pytest.mark.django_db
def test_reset_link_is_single_use(api, user):
    api.post("/api/v1/auth/password/forgot/", {"email": user.email}, format="json")
    uid, token = _link_params(mail.outbox[0].body)
    first = api.post("/api/v1/auth/password/reset/", {"uid": uid, "token": token, "new_password": NEW_PW}, format="json")
    again = api.post("/api/v1/auth/password/reset/", {"uid": uid, "token": token, "new_password": "Another-one-777!"}, format="json")
    assert first.status_code == 200
    assert again.status_code == 400
    user.refresh_from_db()
    assert user.check_password(NEW_PW)


@pytest.mark.django_db
def test_reset_rejects_bad_token_and_garbage_uid(api, user):
    api.post("/api/v1/auth/password/forgot/", {"email": user.email}, format="json")
    uid, token = _link_params(mail.outbox[0].body)
    assert api.post("/api/v1/auth/password/reset/", {"uid": uid, "token": "x" * 30, "new_password": NEW_PW}, format="json").status_code == 400
    assert api.post("/api/v1/auth/password/reset/", {"uid": "!!!", "token": token, "new_password": NEW_PW}, format="json").status_code == 400
    assert api.post("/api/v1/auth/password/reset/", {"uid": "OTk5", "token": token, "new_password": NEW_PW}, format="json").status_code == 400
    user.refresh_from_db()
    assert user.check_password(PW)


@pytest.mark.django_db
def test_reset_expires_after_an_hour(api, user, monkeypatch):
    api.post("/api/v1/auth/password/forgot/", {"email": user.email}, format="json")
    uid, token = _link_params(mail.outbox[0].body)
    # PasswordResetTokenGenerator reads time through its own _now(); jump it two hours ahead.
    from django.contrib.auth.tokens import default_token_generator
    from datetime import datetime, timedelta

    monkeypatch.setattr(default_token_generator, "_now", lambda: datetime.now() + timedelta(hours=2))
    res = api.post("/api/v1/auth/password/reset/", {"uid": uid, "token": token, "new_password": NEW_PW}, format="json")
    assert res.status_code == 400


@pytest.mark.django_db
def test_reset_enforces_password_rules(api, user):
    api.post("/api/v1/auth/password/forgot/", {"email": user.email}, format="json")
    uid, token = _link_params(mail.outbox[0].body)
    res = api.post("/api/v1/auth/password/reset/", {"uid": uid, "token": token, "new_password": "password123"}, format="json")
    assert res.status_code == 400
    user.refresh_from_db()
    assert user.check_password(PW)


# --------------------------------- change email ---------------------------------


def _request_change(api, new="new@example.com", password=PW):
    return api.post("/api/v1/account/email/", {"new_email": new, "password": password}, format="json")


def _confirm_token(body):
    return re.search(r"token=(\S+)", body).group(1)


@pytest.mark.django_db
def test_email_change_requires_login(api):
    assert _request_change(api).status_code == 401


@pytest.mark.django_db
def test_email_change_wrong_password(api, user):
    _signed_in(api, user)
    assert _request_change(api, password="nope").status_code == 400
    assert mail.outbox == []


@pytest.mark.django_db
def test_email_change_rejects_taken_and_same(api, user):
    User.objects.create_user("taken@example.com", "taken@example.com", PW)
    _signed_in(api, user)
    assert _request_change(api, new="TAKEN@example.com").status_code == 400
    assert _request_change(api, new="ayesha@example.com").status_code == 400
    assert mail.outbox == []


@pytest.mark.django_db
def test_email_change_full_flow(api, user):
    _signed_in(api, user)
    assert _request_change(api, new="New@Example.com").status_code == 200
    user.refresh_from_db()
    assert user.email == "ayesha@example.com"  # unchanged until confirmed
    assert mail.outbox[0].to == ["new@example.com"]
    token = _confirm_token(mail.outbox[0].body)
    mail.outbox.clear()

    anon = APIClient()  # confirm works from a browser that is not signed in
    res = anon.post("/api/v1/account/email/confirm/", {"token": token}, format="json")
    assert res.status_code == 200
    user.refresh_from_db()
    assert user.email == user.username == "new@example.com"
    assert mail.outbox[0].to == ["ayesha@example.com"]  # old address is told
    login = anon.post("/api/v1/auth/login/", {"email": "new@example.com", "password": PW}, format="json")
    assert login.status_code == 200


@pytest.mark.django_db
def test_email_change_link_single_use(api, user):
    _signed_in(api, user)
    _request_change(api)
    token = _confirm_token(mail.outbox[0].body)
    assert api.post("/api/v1/account/email/confirm/", {"token": token}, format="json").status_code == 200
    assert api.post("/api/v1/account/email/confirm/", {"token": token}, format="json").status_code == 400


@pytest.mark.django_db
def test_email_change_tampered_or_expired_token(api, user, monkeypatch):
    _signed_in(api, user)
    _request_change(api)
    token = _confirm_token(mail.outbox[0].body)
    assert api.post("/api/v1/account/email/confirm/", {"token": token[:-3] + "abc"}, format="json").status_code == 400
    real = time.time()
    monkeypatch.setattr("django.core.signing.time.time", lambda: real + 60 * 60 * 25)
    assert api.post("/api/v1/account/email/confirm/", {"token": token}, format="json").status_code == 400
    user.refresh_from_db()
    assert user.email == "ayesha@example.com"


@pytest.mark.django_db
def test_email_taken_between_request_and_confirm(api, user):
    _signed_in(api, user)
    _request_change(api, new="race@example.com")
    token = _confirm_token(mail.outbox[0].body)
    User.objects.create_user("race@example.com", "race@example.com", PW)
    assert api.post("/api/v1/account/email/confirm/", {"token": token}, format="json").status_code == 400
    user.refresh_from_db()
    assert user.email == "ayesha@example.com"


@pytest.mark.django_db
def test_email_change_keeps_staff_username(api):
    staff = User.objects.create_user("owner", "owner@wansi.pk", PW, is_staff=True)
    _signed_in(api, staff)
    _request_change(api, new="boss@wansi.pk")
    api.post("/api/v1/account/email/confirm/", {"token": _confirm_token(mail.outbox[0].body)}, format="json")
    staff.refresh_from_db()
    assert staff.email == "boss@wansi.pk"
    assert staff.username == "owner"


# -------------------------------- delete account --------------------------------


@pytest.mark.django_db
def test_delete_requires_login(api):
    assert api.post("/api/v1/account/delete/", {"password": PW}, format="json").status_code == 401


@pytest.mark.django_db
def test_delete_wrong_password_changes_nothing(api, user):
    _signed_in(api, user)
    assert api.post("/api/v1/account/delete/", {"password": "nope"}, format="json").status_code == 400
    assert User.objects.filter(pk=user.pk).exists()


@pytest.mark.django_db
def test_delete_blocks_staff(api):
    staff = User.objects.create_user("owner", "owner@wansi.pk", PW, is_staff=True)
    _signed_in(api, staff)
    assert api.post("/api/v1/account/delete/", {"password": PW}, format="json").status_code == 403
    assert User.objects.filter(pk=staff.pk).exists()


@pytest.mark.django_db
def test_delete_removes_account_data_but_keeps_orders(api, user):
    key = _signed_in(api, user)
    api.post("/api/v1/account/email/", {"new_email": "zzz@example.com", "password": PW}, format="json")  # no-op noise
    mail.outbox.clear()
    Subscriber.objects.create(email="ayesha@example.com")
    Subscriber.objects.create(email="other@example.com")
    order = Order.objects.create(
        order_number="WNKEEP0001", user=user, customer_name="Ayesha", customer_phone="03001234567",
        address_line="x", city="Lahore", subtotal=1, shipping_fee=0, total=1, idempotency_key="del-1",
    )
    res = api.post("/api/v1/account/delete/", {"password": PW}, format="json")
    assert res.status_code == 204
    assert not User.objects.filter(pk=user.pk).exists()
    assert not Token.objects.filter(key=key).exists()
    assert not Subscriber.objects.filter(email="ayesha@example.com").exists()
    assert Subscriber.objects.filter(email="other@example.com").exists()
    order.refresh_from_db()
    assert order.user is None and order.customer_name == "Ayesha"
    assert mail.outbox[0].to == ["ayesha@example.com"]
    api.credentials(HTTP_AUTHORIZATION=f"Token {key}")
    assert api.get("/api/v1/auth/me/").status_code == 401


@pytest.mark.django_db
def test_deleted_email_can_register_again(api, user):
    _signed_in(api, user)
    api.post("/api/v1/account/delete/", {"password": PW}, format="json")
    api.credentials()
    res = api.post("/api/v1/auth/register/", {"first_name": "A", "email": "ayesha@example.com", "password": NEW_PW}, format="json")
    assert res.status_code == 201


@pytest.mark.django_db
def test_error_messages_are_not_double_labelled(api, user):
    _signed_in(api, user)
    wrong = api.post("/api/v1/account/delete/", {"password": "nope"}, format="json").json()["error"]["message"]
    assert wrong == "Password is incorrect."
    same = _request_change(api, new="ayesha@example.com").json()["error"]["message"]
    assert same == "That is already your email."
    cur = api.post("/api/v1/auth/password/", {"current_password": "bad", "new_password": NEW_PW}, format="json")
    assert cur.json()["error"]["message"] == "Current password is incorrect."
