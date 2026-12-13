from django.contrib.auth import authenticate, get_user_model
from rest_framework import generics, permissions, status
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from config.auth import token_expired
from config.throttles import LoginIdentThrottle
from orders.models import Order
from orders.serializers import OrderSerializer

from .models import Address, CustomerProfile, WishlistItem
from .serializers import (
    AddressSerializer,
    LoginSerializer,
    MeSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
)

User = get_user_model()


def _profile(user):
    profile, _ = CustomerProfile.objects.get_or_create(user=user)
    return profile


def _auth_payload(user):
    token, _ = Token.objects.get_or_create(user=user)
    if token_expired(token):
        token.delete()
        token = Token.objects.create(user=user)
    return {"token": token.key, "user": MeSerializer(user).data}


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"

    def post(self, request):
        ser = RegisterSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = ser.save()
        # Attach earlier guest orders placed with the same email.
        Order.objects.filter(user__isnull=True, customer_email__iexact=user.email).update(user=user)
        return Response(_auth_payload(user), status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle, LoginIdentThrottle]
    throttle_scope = "login"

    def post(self, request):
        ser = LoginSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        ident = ser.validated_data["email"].strip()
        # Accept email or username (staff accounts often use a username).
        match = User.objects.filter(email__iexact=ident).first()
        username = match.get_username() if match else ident
        user = authenticate(request, username=username, password=ser.validated_data["password"])
        if not user or not user.is_active:
            return Response(
                {
                    "error": {
                        "code": "invalid_credentials",
                        "message": "Email or password is incorrect.",
                        "fields": {},
                    }
                },
                status=400,
            )
        return Response(_auth_payload(user))


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(MeSerializer(request.user).data)

    def patch(self, request):
        ser = ProfileUpdateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = request.user
        for f in ("first_name", "last_name"):
            if f in ser.validated_data:
                setattr(user, f, ser.validated_data[f])
        user.save()
        if "phone" in ser.validated_data:
            profile = _profile(user)
            profile.phone = ser.validated_data["phone"]
            profile.save()
        return Response(MeSerializer(user).data)


class MyOrdersView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return (
            Order.objects.filter(user=self.request.user)
            .prefetch_related("items__variant__product__images", "events")
            .order_by("-created_at")
        )


class AddressListView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AddressSerializer
    pagination_class = None

    def get_queryset(self):
        return Address.objects.filter(profile=_profile(self.request.user)).order_by(
            "-is_default", "id"
        )

    def perform_create(self, serializer):
        profile = _profile(self.request.user)
        first = not profile.addresses.exists()
        addr = serializer.save(profile=profile, is_default=serializer.validated_data.get("is_default") or first)
        if addr.is_default:
            profile.addresses.exclude(pk=addr.pk).update(is_default=False)


class AddressDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AddressSerializer

    def get_queryset(self):
        return Address.objects.filter(profile=_profile(self.request.user))

    def perform_update(self, serializer):
        addr = serializer.save()
        if addr.is_default:
            addr.profile.addresses.exclude(pk=addr.pk).update(is_default=False)


class WishlistView(APIView):
    """GET → slugs. POST {slugs:[...]} merges. DELETE ?slug= removes."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile = _profile(request.user)
        return Response({"slugs": list(profile.wishlist.values_list("product_slug", flat=True))})

    def post(self, request):
        profile = _profile(request.user)
        slugs = request.data.get("slugs") or []
        if isinstance(slugs, str):
            slugs = [slugs]
        for slug in slugs[:100]:
            WishlistItem.objects.get_or_create(profile=profile, product_slug=str(slug)[:50])
        return self.get(request)

    def delete(self, request):
        profile = _profile(request.user)
        profile.wishlist.filter(product_slug=request.query_params.get("slug", "")).delete()
        return self.get(request)
