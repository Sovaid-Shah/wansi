from django.conf import settings
from django.db import models


class CustomerProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile"
    )
    phone = models.CharField(max_length=30, blank=True)

    def __str__(self):
        return self.user.get_username()


class Address(models.Model):
    profile = models.ForeignKey(CustomerProfile, related_name="addresses", on_delete=models.CASCADE)
    label = models.CharField(max_length=40, default="Home")
    line = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    area = models.CharField(max_length=100, blank=True)
    is_default = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.label} — {self.city}"


class WishlistItem(models.Model):
    profile = models.ForeignKey(CustomerProfile, related_name="wishlist", on_delete=models.CASCADE)
    product_slug = models.SlugField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("profile", "product_slug")
