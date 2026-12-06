from rest_framework import serializers

from .models import Collection, Product, ProductImage, Variant


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ("id", "image", "alt", "sort_order", "is_primary")


class VariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = Variant
        fields = (
            "id",
            "sku",
            "size",
            "color",
            "color_hex",
            "price",
            "compare_at_price",
            "stock",
            "is_active",
        )


class ProductCardSerializer(serializers.ModelSerializer):
    price = serializers.SerializerMethodField()
    compare_at_price = serializers.SerializerMethodField()
    primary_image = serializers.SerializerMethodField()
    secondary_image = serializers.SerializerMethodField()
    colors = serializers.SerializerMethodField()
    in_stock = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            "id",
            "slug",
            "title",
            "price",
            "compare_at_price",
            "primary_image",
            "secondary_image",
            "colors",
            "in_stock",
            "fabric",
            "piece_count",
            "season",
        )

    def get_in_stock(self, obj):
        return obj.has_stock()

    def _active_variants(self, obj):
        variants = list(obj.variants.all())
        return [v for v in variants if v.is_active]

    def get_price(self, obj):
        active = self._active_variants(obj)
        if not active:
            return None
        return str(min(active, key=lambda v: v.price).price)

    def get_compare_at_price(self, obj):
        active = self._active_variants(obj)
        if not active:
            return None
        v = min(active, key=lambda x: x.price)
        return str(v.compare_at_price) if v.compare_at_price else None

    def _url(self, img):
        if not img or not img.image:
            return None
        url = img.image.url
        request = self.context.get("request")
        if request is not None:
            try:
                return request.build_absolute_uri(url)
            except Exception:
                return url
        return url

    def get_secondary_image(self, obj):
        images = list(obj.images.all())
        primary = next((i for i in images if i.is_primary), None) or (images[0] if images else None)
        rest = [i for i in images if i is not primary]
        return self._url(rest[0]) if rest else None

    def get_primary_image(self, obj):
        images = list(obj.images.all())
        img = next((i for i in images if i.is_primary), None) or (images[0] if images else None)
        if not img or not img.image:
            return None
        url = img.image.url
        request = self.context.get("request")
        if request is not None:
            try:
                return request.build_absolute_uri(url)
            except Exception:
                return url
        return url

    def get_colors(self, obj):
        seen = {}
        for v in self._active_variants(obj):
            if v.color and v.color not in seen:
                seen[v.color] = {"name": v.color, "hex": v.color_hex or "#000000"}
        return list(seen.values())



class ProductDetailSerializer(ProductCardSerializer):
    variants = VariantSerializer(many=True, read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    collections = serializers.SlugRelatedField(many=True, read_only=True, slug_field="slug")

    class Meta:
        model = Product
        fields = (
            "id",
            "slug",
            "title",
            "price",
            "compare_at_price",
            "primary_image",
            "secondary_image",
            "colors",
            "short_description",
            "description",
            "fabric",
            "piece_count",
            "season",
            "occasion",
            "silhouette",
            "seo_title",
            "seo_description",
            "variants",
            "images",
            "in_stock",
            "collections",
        )


class CollectionSerializer(serializers.ModelSerializer):
    cover_image = serializers.SerializerMethodField()
    product_count = serializers.SerializerMethodField()

    def get_product_count(self, obj):
        return obj.products.filter(status=Product.Status.LIVE).count()

    def get_cover_image(self, obj):
        """Collection hero if set, otherwise the newest live product's primary image."""
        if obj.hero_image:
            return obj.hero_image.url
        product = obj.products.filter(status=Product.Status.LIVE).order_by("-created_at").first()
        if not product:
            return None
        imgs = list(product.images.all())
        img = next((i for i in imgs if i.is_primary), None) or (imgs[0] if imgs else None)
        return img.image.url if img and img.image else None

    class Meta:
        model = Collection
        fields = (
            "cover_image",
            "product_count",
            "id",
            "title",
            "slug",
            "description",
            "intro",
            "seo_title",
            "seo_description",
            "hero_image",
            "sort_order",
        )
