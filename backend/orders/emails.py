import logging

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string

log = logging.getLogger(__name__)


def _send(template: str, subject: str, to: list[str], ctx: dict) -> None:
    msg = EmailMultiAlternatives(
        subject, render_to_string(f"orders/email/{template}.txt", ctx), settings.DEFAULT_FROM_EMAIL, to
    )
    msg.attach_alternative(render_to_string(f"orders/email/{template}.html", ctx), "text/html")
    msg.send()


def send_order_emails(order) -> None:
    """Customer confirmation plus a staff alert. Runs after the order commits.

    A mail failure is logged and never fails the order: the customer already has a placed COD order.
    Subjects use only the order number, so nothing customer-typed reaches a header.
    """
    ctx = {
        "order": order,
        "items": list(order.items.all()),
        "store": settings.STORE_NAME,
        "track_url": f"{settings.SITE_URL}/track-order",
    }
    jobs = []
    if order.customer_email:
        jobs.append(("confirmation", f"Your {settings.STORE_NAME} order {order.order_number}", [order.customer_email]))
    if settings.ORDER_NOTIFY_EMAILS:
        jobs.append(("staff_alert", f"New order {order.order_number}: PKR {order.total}", settings.ORDER_NOTIFY_EMAILS))
    for template, subject, to in jobs:
        try:
            _send(template, subject, to, ctx)
        except Exception:
            log.exception("order email %s failed for %s", template, order.order_number)
