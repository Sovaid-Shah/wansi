from datetime import timedelta

from django.conf import settings
from django.utils import timezone
from rest_framework.authentication import TokenAuthentication
from rest_framework.exceptions import AuthenticationFailed


class ExpiringTokenAuthentication(TokenAuthentication):
    """DRF tokens never expire by default; a leaked one would be valid forever."""

    def authenticate_credentials(self, key):
        user, token = super().authenticate_credentials(key)
        if token_expired(token):
            token.delete()
            raise AuthenticationFailed("Token expired.")
        return user, token


def token_expired(token) -> bool:
    return token.created < timezone.now() - timedelta(days=settings.TOKEN_TTL_DAYS)
