import pytest
from rest_framework.test import APIClient

from catalog.tests.factories import ProductFactory, VariantFactory
from cms.models import Page


@pytest.mark.django_db
def test_sitemap_data_lists_live_products_only():
    live = ProductFactory(status="live", slug="live-seo")
    VariantFactory(product=live, sku="SEO-L")
    ProductFactory(status="draft", slug="draft-seo")
    api = APIClient()
    res = api.get("/api/v1/sitemap-data/")
    assert res.status_code == 200
    assert "live-seo" in res.data["products"]
    assert "draft-seo" not in res.data["products"]
    # facet query strings are never listed
    assert all("?" not in p for p in res.data["products"])


@pytest.mark.django_db
def test_product_detail_has_seo_fields():
    p = ProductFactory(slug="seo-pdp", seo_title="Title A", seo_description="Desc A")
    VariantFactory(product=p, sku="SEO-P")
    api = APIClient()
    res = api.get("/api/v1/products/seo-pdp/")
    assert res.status_code == 200
    assert res.data["seo_title"] == "Title A"
    assert res.data["seo_description"] == "Desc A"


@pytest.mark.django_db
def test_guide_page_unique_slug():
    Page.objects.create(title="Guide", slug="unstitched-vs-pret", body="Body", is_published=True)
    api = APIClient()
    res = api.get("/api/v1/pages/unstitched-vs-pret/")
    assert res.status_code == 200
    assert res.data["title"] == "Guide"
