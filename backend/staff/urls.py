from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter(trailing_slash=True)
router.register("orders", views.OrderViewSet, basename="staff-orders")
router.register("products", views.ProductViewSet, basename="staff-products")
router.register("images", views.ProductImageViewSet, basename="staff-images")
router.register("variants", views.VariantViewSet, basename="staff-variants")
router.register("collections", views.CollectionViewSet, basename="staff-collections")
router.register("coupons", views.CouponViewSet, basename="staff-coupons")
router.register("shipping-zones", views.ShippingZoneViewSet, basename="staff-shipping")
router.register("campaigns", views.CampaignViewSet, basename="staff-campaigns")
router.register("pages", views.PageViewSet, basename="staff-pages")
router.register("lookbooks", views.LookbookViewSet, basename="staff-lookbooks")

urlpatterns = [
    path("dashboard/", views.DashboardView.as_view()),
    path("customers/", views.CustomersView.as_view()),
    path("customers/orders/", views.CustomerOrdersView.as_view()),
    path("", include(router.urls)),
]
