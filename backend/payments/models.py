from django.db import models


class PaymentAttempt(models.Model):
    """Stub for prepaid (JazzCash/EasyPaisa/PayFast) — COD needs no row."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        SUCCEEDED = "succeeded", "Succeeded"
        FAILED = "failed", "Failed"

    order_number = models.CharField(max_length=32, db_index=True)
    provider = models.CharField(max_length=40, default="stub")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    external_id = models.CharField(max_length=120, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.order_number} {self.status}"
