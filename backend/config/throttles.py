import hashlib

from rest_framework.throttling import SimpleRateThrottle


class LoginIdentThrottle(SimpleRateThrottle):
    """Limits sign-in attempts per account, so rotating IPs cannot brute-force one password."""

    scope = "login_account"

    def get_cache_key(self, request, view):
        ident = str(request.data.get("email", "")).strip().lower()
        if not ident:
            return None
        return self.cache_format % {
            "scope": self.scope,
            "ident": hashlib.sha256(ident.encode()).hexdigest(),
        }


class ForgotEmailThrottle(LoginIdentThrottle):
    """Caps reset emails per address so the form cannot be used to flood someone's inbox."""

    scope = "forgot_email"
