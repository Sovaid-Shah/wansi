from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from catalog.views import (
    FacetsView,
    CollectionDetailView,
    CollectionListView,
    CollectionProductsView,
    ProductDetailView,
    ProductListView,
    SearchView,
)
from cms.views import (
    CampaignListView,
    LookbookDetailView,
    LookbookListView,
    PageDetailView,
    SitemapDataView,
    SubscribeView,
)
from customers.views import (
    AddressDetailView,
    AddressListView,
    LoginView,
    LogoutView,
    ChangePasswordView,
    DeleteAccountView,
    EmailChangeConfirmView,
    EmailChangeRequestView,
    ForgotPasswordView,
    ResetPasswordView,
    MeView,
    MyOrdersView,
    RegisterView,
    WishlistView,
)
from orders.views import (
    CartItemDetailView,
    CartView,
    CheckoutView,
    CouponCheckView,
    OrderDetailView,
    ShippingQuoteView,
    TrackOrderView,
)

api = [
    path("products/", ProductListView.as_view()),
    path("products/<slug:slug>/", ProductDetailView.as_view()),
    path("collections/", CollectionListView.as_view()),
    path("collections/<slug:slug>/", CollectionDetailView.as_view()),
    path("collections/<slug:slug>/products/", CollectionProductsView.as_view()),
    path("search/", SearchView.as_view()),
    path("facets/", FacetsView.as_view()),
    path("cart/", CartView.as_view()),
    path("cart/items/<int:item_id>/", CartItemDetailView.as_view()),
    path("checkout/", CheckoutView.as_view()),
    path("coupons/check/", CouponCheckView.as_view()),
    path("orders/track/", TrackOrderView.as_view()),
    path("orders/<str:order_number>/", OrderDetailView.as_view()),
    path("shipping/quote/", ShippingQuoteView.as_view()),
    path("pages/<slug:slug>/", PageDetailView.as_view()),
    path("campaigns/", CampaignListView.as_view()),
    path("newsletter/", SubscribeView.as_view()),
    path("lookbooks/", LookbookListView.as_view()),
    path("lookbooks/<slug:slug>/", LookbookDetailView.as_view()),
    path("sitemap-data/", SitemapDataView.as_view()),
    # Customer accounts
    path("auth/register/", RegisterView.as_view()),
    path("auth/login/", LoginView.as_view()),
    path("auth/logout/", LogoutView.as_view()),
    path("auth/me/", MeView.as_view()),
    path("auth/password/", ChangePasswordView.as_view()),
    path("auth/password/forgot/", ForgotPasswordView.as_view()),
    path("auth/password/reset/", ResetPasswordView.as_view()),
    path("account/email/", EmailChangeRequestView.as_view()),
    path("account/email/confirm/", EmailChangeConfirmView.as_view()),
    path("account/delete/", DeleteAccountView.as_view()),
    path("account/orders/", MyOrdersView.as_view()),
    path("account/addresses/", AddressListView.as_view()),
    path("account/addresses/<int:pk>/", AddressDetailView.as_view()),
    path("account/wishlist/", WishlistView.as_view()),
    # Staff (admin panel)
    path("staff/", include("staff.urls")),
]

admin.site.site_header = "Wansi — Data admin"
admin.site.site_title = "Wansi"
admin.site.index_title = "Raw data (day-to-day work lives in the Wansi admin panel at /admin on the storefront)"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", include(api)),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
