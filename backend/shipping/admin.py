from django.contrib import admin

from .models import ShippingZone


@admin.register(ShippingZone)
class ShippingZoneAdmin(admin.ModelAdmin):
    list_display = ("name", "city", "fee", "free_over", "is_active")
    list_filter = ("is_active",)
