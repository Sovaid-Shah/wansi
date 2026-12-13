from rest_framework import serializers

from .models import Campaign, Coupon, Lookbook, Page, Subscriber


class PageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Page
        fields = ("title", "slug", "body", "seo_title", "seo_description")


class CampaignSerializer(serializers.ModelSerializer):
    class Meta:
        model = Campaign
        fields = (
            "title",
            "slug",
            "headline",
            "support_line",
            "cta_label",
            "cta_href",
            "image",
            "sort_order",
        )


class LookbookSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lookbook
        fields = ("title", "slug", "body", "cover_image", "product_slugs", "created_at")


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = ("code", "percent_off", "amount_off", "is_active")


class SubscribeSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)

    def save(self, **kwargs):
        # Re-subscribing is not an error: answer the same either way.
        sub, created = Subscriber.objects.get_or_create(email=self.validated_data["email"].strip().lower())
        return sub, created
