import pytest
from django.test.utils import override_settings
from rest_framework.test import APIClient

from catalog.tests.factories import CollectionFactory, ProductFactory, VariantFactory


@pytest.fixture
def api():
    return APIClient()


@pytest.mark.django_db
def test_product_list_slim_payload(api):
    p = ProductFactory(description="LONG " * 50)
    VariantFactory(product=p)
    res = api.get("/api/v1/products/")
    assert res.status_code == 200
    item = res.data["results"][0]
    assert "description" not in item
    assert "slug" in item and "price" in item and "in_stock" in item


@pytest.mark.django_db
def test_filter_by_fabric(api):
    p1 = ProductFactory(fabric="lawn", slug="lawn-one")
    VariantFactory(product=p1, sku="L1")
    p2 = ProductFactory(fabric="khaddar", slug="khad-one")
    VariantFactory(product=p2, sku="K1")
    res = api.get("/api/v1/products/", {"fabric": "lawn"})
    slugs = [r["slug"] for r in res.data["results"]]
    assert "lawn-one" in slugs
    assert "khad-one" not in slugs


@pytest.mark.django_db
def test_product_list_query_budget(api, django_assert_max_num_queries):
    for i in range(5):
        p = ProductFactory(slug=f"q-{i}")
        VariantFactory(product=p, sku=f"Q-{i}")
    # card serializer may hit variants/images — keep bounded
    with django_assert_max_num_queries(20):
        res = api.get("/api/v1/products/")
    assert res.status_code == 200


@pytest.mark.django_db
def test_collection_products(api):
    c = CollectionFactory(slug="ready-to-wear")
    p = ProductFactory(slug="rtw-1")
    p.collections.add(c)
    VariantFactory(product=p, sku="RTW1")
    res = api.get("/api/v1/collections/ready-to-wear/products/")
    assert res.status_code == 200
    assert any(x["slug"] == "rtw-1" for x in res.data["results"])
