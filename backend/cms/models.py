from django.db import models
from django.utils.text import slugify


class Page(models.Model):
    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)
    body = models.TextField()
    seo_title = models.CharField(max_length=70, blank=True)
    seo_description = models.CharField(max_length=160, blank=True)
    is_published = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.title)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title


class Campaign(models.Model):
    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)
    headline = models.CharField(max_length=200)
    support_line = models.CharField(max_length=300, blank=True)
    cta_label = models.CharField(max_length=80, default="Shop now")
    cta_href = models.CharField(max_length=255, default="/collections/ready-to-wear")
    image = models.ImageField(upload_to="campaigns/", blank=True, null=True)
    is_active = models.BooleanField(default=False)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order"]

    def __str__(self):
        return self.title


class Lookbook(models.Model):
    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)
    body = models.TextField(blank=True)
    cover_image = models.ImageField(upload_to="lookbooks/", blank=True, null=True)
    is_published = models.BooleanField(default=False)
    product_slugs = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class Coupon(models.Model):
    code = models.CharField(max_length=40, unique=True)
    percent_off = models.PositiveSmallIntegerField(null=True, blank=True)
    amount_off = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    min_subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    usage_limit = models.PositiveIntegerField(null=True, blank=True)
    times_used = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.code

    def save(self, *args, **kwargs):
        self.code = (self.code or "").strip().upper()
        super().save(*args, **kwargs)

    def check_usable(self, subtotal):
        """Return (ok, message). Never raises."""
        from django.utils import timezone

        now = timezone.now()
        if not self.is_active:
            return False, "This code is no longer active."
        if self.starts_at and now < self.starts_at:
            return False, "This code is not active yet."
        if self.ends_at and now > self.ends_at:
            return False, "This code has expired."
        if self.usage_limit is not None and self.times_used >= self.usage_limit:
            return False, "This code has reached its usage limit."
        if subtotal < self.min_subtotal:
            return False, f"Spend Rs. {int(self.min_subtotal):,} or more to use this code."
        return True, ""

    def discount_for(self, subtotal):
        from decimal import Decimal

        amount = Decimal("0")
        if self.percent_off:
            amount = (subtotal * Decimal(self.percent_off) / Decimal(100)).quantize(Decimal("1"))
        elif self.amount_off:
            amount = Decimal(self.amount_off)
        return min(amount, subtotal)


class Subscriber(models.Model):
    """Newsletter sign-up from the storefront footer. One row per email."""

    email = models.EmailField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        self.email = (self.email or "").strip().lower()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.email
