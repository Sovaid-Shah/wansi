from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core import signing
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import generics, permissions, serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from config.auth import token_expired
from cms.models import Subscriber
from config.throttles import ForgotEmailThrottle, LoginIdentThrottle
from orders.models import Order
from orders.serializers import OrderSerializer

from .emails import send_notice
from .models import Address, CustomerProfile, WishlistItem
from .serializers import (
    AddressSerializer,
    ChangePasswordSerializer,
    DeleteAccountSerializer,
    EmailChangeSerializer,
    EmailConfirmSerializer,
    ForgotPasswordSerializer,
    ResetPasswordSerializer,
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


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password"

    def post(self, request):
        ser = ChangePasswordSerializer(data=request.data, context={"user": request.user})
        ser.is_valid(raise_exception=True)
        request.user.set_password(ser.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        # Sign out every other device: a stolen token must not survive a password change.
        Token.objects.filter(user=request.user).delete()
        return Response({"token": Token.objects.create(user=request.user).key})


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


# ----------------------------- forgot / reset password -----------------------------


class ForgotPasswordView(APIView):
    """Always answers the same way, so it cannot be used to test which emails have accounts."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle, ForgotEmailThrottle]
    throttle_scope = "password_forgot"

    def post(self, request):
        ser = ForgotPasswordSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        email = ser.validated_data["email"].strip()
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user and user.has_usable_password():
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            url = f"{settings.SITE_URL}/reset-password?uid={uid}&token={default_token_generator.make_token(user)}"
            send_notice(
                user.email,
                f"Reset your {settings.STORE_NAME} password",
                "Reset your password",
                [
                    "Someone asked to reset the password for this account. The link below works for one hour and only once.",
                    "If this was not you, ignore this email. Your password stays as it is.",
                ],
                ("Choose a new password", url),
            )
        return Response({"detail": "If an account uses that email, a reset link is on its way."})


class ResetPasswordView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request):
        ser = ResetPasswordSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        d = ser.validated_data
        try:
            user = User.objects.get(pk=force_str(urlsafe_base64_decode(d["uid"])), is_active=True)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError, UnicodeDecodeError):
            user = None
        if user is None or not default_token_generator.check_token(user, d["token"]):
            raise serializers.ValidationError("This reset link is invalid or has expired. Ask for a new one.")
        try:
            validate_password(d["new_password"], user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"new_password": exc.messages})
        user.set_password(d["new_password"])  # also invalidates this reset link
        user.save(update_fields=["password"])
        Token.objects.filter(user=user).delete()
        send_notice(
            user.email,
            f"Your {settings.STORE_NAME} password was changed",
            "Your password was changed",
            [
                "The password for your account was just reset and every device was signed out.",
                f"If this was not you, email {settings.DEFAULT_FROM_EMAIL} right away.",
            ],
        )
        return Response({"detail": "Password updated. You can sign in now."})


# ---------------------------------- change email ----------------------------------

EMAIL_CHANGE_SALT = "wansi.email-change"
EMAIL_CHANGE_MAX_AGE = 60 * 60 * 24


def _email_taken(email: str, exclude_pk=None) -> bool:
    qs = User.objects.filter(email__iexact=email) | User.objects.filter(username__iexact=email)
    return qs.exclude(pk=exclude_pk).exists()


class EmailChangeRequestView(APIView):
    """Password-confirmed request. Nothing changes until the new address proves it is reachable."""

    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "email_change"

    def post(self, request):
        ser = EmailChangeSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = request.user
        if not user.check_password(ser.validated_data["password"]):
            raise serializers.ValidationError({"password": "Password is incorrect."})
        new = ser.validated_data["new_email"].strip().lower()
        if new == (user.email or "").lower():
            raise serializers.ValidationError("That is already your email.")
        if _email_taken(new, exclude_pk=user.pk):
            raise serializers.ValidationError("That email is already in use.")
        token = signing.dumps({"uid": user.pk, "old": user.email, "new": new}, salt=EMAIL_CHANGE_SALT)
        send_notice(
            new,
            f"Confirm your new {settings.STORE_NAME} email",
            "Confirm your new email",
            [
                f"Confirm this address to use it for your {settings.STORE_NAME} account. The link works for 24 hours.",
                "If you did not ask for this, ignore this email.",
            ],
            ("Confirm email", f"{settings.SITE_URL}/account/confirm-email?token={token}"),
        )
        return Response({"detail": f"We sent a confirmation link to {new}."})


class EmailChangeConfirmView(APIView):
    """Opened from the email, possibly in a browser that is not signed in. The signed token is the proof."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "email_confirm"

    def post(self, request):
        ser = EmailConfirmSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        bad = serializers.ValidationError("This confirmation link is invalid or has expired. Request the change again.")
        try:
            data = signing.loads(ser.validated_data["token"], salt=EMAIL_CHANGE_SALT, max_age=EMAIL_CHANGE_MAX_AGE)
            uid, old, new = data["uid"], data["old"], data["new"]
        except (signing.BadSignature, KeyError):
            raise bad
        user = User.objects.filter(pk=uid, is_active=True).first()
        # The old address is part of the token, so a used or superseded link no longer matches.
        if user is None or (user.email or "") != old:
            raise bad
        if _email_taken(new, exclude_pk=user.pk):
            raise serializers.ValidationError("That email is now used by another account.")
        try:
            with transaction.atomic():
                if user.username.lower() == old.lower():
                    user.username = new
                user.email = new
                user.save(update_fields=["username", "email"])
        except IntegrityError:
            raise serializers.ValidationError("That email is now used by another account.")
        send_notice(
            old,
            f"Your {settings.STORE_NAME} email was changed",
            "Your account email was changed",
            [
                f"The email for your account was changed to {new}.",
                f"If this was not you, email {settings.DEFAULT_FROM_EMAIL} right away.",
            ],
        )
        return Response({"email": new})


# --------------------------------- delete account ---------------------------------


class DeleteAccountView(APIView):
    """Removes the login, saved addresses, wishlist and newsletter signup.

    Orders stay: they are our delivery and tax records. They lose the link to the account.
    """

    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "account_delete"

    def post(self, request):
        ser = DeleteAccountSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = request.user
        if user.is_staff or user.is_superuser:
            raise PermissionDenied("Staff accounts cannot be deleted here. Ask another admin.")
        if not user.check_password(ser.validated_data["password"]):
            raise serializers.ValidationError({"password": "Password is incorrect."})
        email = user.email
        with transaction.atomic():
            if email:
                Subscriber.objects.filter(email__iexact=email).delete()
            user.delete()
        if email:
            send_notice(
                email,
                f"Your {settings.STORE_NAME} account was deleted",
                "Your account was deleted",
                [
                    "Your sign-in, saved addresses and wishlist are gone.",
                    "Past orders stay in our records so we can honour exchanges and meet tax rules.",
                ],
            )
        return Response(status=status.HTTP_204_NO_CONTENT)
