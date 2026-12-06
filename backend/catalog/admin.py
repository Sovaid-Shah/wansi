from django.contrib import admin

from .models import Collection, Product, ProductImage, Variant


class VariantInline(admin.TabularInline):
    model = Variant
    extra = 1


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("title", "status", "fabric", "piece_count", "season", "is_featured")
    list_filter = ("status", "fabric", "season", "piece_count")
    search_fields = ("title", "slug", "seo_title")
    prepopulated_fields = {"slug": ("title",)}
    filter_horizontal = ("collections",)
    inlines = [VariantInline, ProductImageInline]
    fieldsets = (
        (None, {"fields": ("title", "slug", "status", "is_featured", "collections")}),
        ("Copy", {"fields": ("short_description", "description")}),
        ("Attributes", {"fields": ("fabric", "piece_count", "season", "occasion", "silhouette")}),
        ("SEO", {"fields": ("seo_title", "seo_description")}),
    )


@admin.register(Collection)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "is_published", "sort_order")
    prepopulated_fields = {"slug": ("title",)}
    search_fields = ("title", "seo_title")


@admin.register(Variant)
class VariantAdmin(admin.ModelAdmin):
    list_display = ("sku", "product", "size", "color", "price", "stock", "is_active")
    list_filter = ("is_active", "size", "color")
    search_fields = ("sku", "product__title")
