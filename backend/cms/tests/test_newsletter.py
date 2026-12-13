import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from cms.models import Subscriber


@pytest.fixture(autouse=True)
def _reset_throttle():
    cache.clear()


@pytest.fixture
def api():
    return APIClient()


@pytest.mark.django_db
def test_subscribe_creates_lowercased_subscriber(api):
    res = api.post("/api/v1/newsletter/", {"email": "  Ayesha@Example.com "}, format="json")
    assert res.status_code == 201
    assert Subscriber.objects.get().email == "ayesha@example.com"


@pytest.mark.django_db
def test_subscribe_twice_is_not_an_error(api):
    api.post("/api/v1/newsletter/", {"email": "a@example.com"}, format="json")
    res = api.post("/api/v1/newsletter/", {"email": "A@example.com"}, format="json")
    assert res.status_code == 200
    assert Subscriber.objects.count() == 1


@pytest.mark.django_db
def test_subscribe_rejects_bad_email(api):
    res = api.post("/api/v1/newsletter/", {"email": "not-an-email"}, format="json")
    assert res.status_code == 400
    assert Subscriber.objects.count() == 0


@pytest.mark.django_db
def test_subscribe_is_rate_limited(api):
    for i in range(10):
        assert api.post("/api/v1/newsletter/", {"email": f"u{i}@example.com"}, format="json").status_code == 201
    assert api.post("/api/v1/newsletter/", {"email": "late@example.com"}, format="json").status_code == 429
