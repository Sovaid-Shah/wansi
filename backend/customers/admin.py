from django.contrib import admin

from .models import Address, CustomerProfile, WishlistItem


class AddressInline(admin.TabularInline):
    model = Address
    extra = 0


class WishlistInline(admin.TabularInline):
    model = WishlistItem
    extra = 0


@admin.register(CustomerProfile)
class CustomerProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "phone")
    inlines = [AddressInline, WishlistInline]
