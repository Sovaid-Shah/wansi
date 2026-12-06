from django.db import models


class ShippingZone(models.Model):
    name = models.CharField(max_length=100)
    city = models.CharField(max_length=100, db_index=True)
    fee = models.DecimalField(max_digits=10, decimal_places=2, default=250)
    free_over = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["city"]

    def __str__(self):
        return f"{self.city} ({self.fee})"

    def fee_for(self, subtotal):
        if self.free_over is not None and subtotal >= self.free_over:
            return 0
        return self.fee
