import logging

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string

log = logging.getLogger(__name__)


def send_notice(to: str, subject: str, heading: str, lines: list[str], button: tuple[str, str] | None = None) -> None:
    """Account email: a heading, a few lines and at most one button.

    Failures are logged, not raised. Callers never put customer-typed text in the subject.
    """
    ctx = {
        "store": settings.STORE_NAME,
        "heading": heading,
        "lines": lines,
        "button_label": button[0] if button else "",
        "button_url": button[1] if button else "",
    }
    try:
        msg = EmailMultiAlternatives(
            subject, render_to_string("customers/email/notice.txt", ctx), settings.DEFAULT_FROM_EMAIL, [to]
        )
        msg.attach_alternative(render_to_string("customers/email/notice.html", ctx), "text/html")
        msg.send()
    except Exception:
        log.exception("account email failed (%s)", subject)
