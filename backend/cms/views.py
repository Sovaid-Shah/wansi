from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Campaign, Lookbook, Page
from .serializers import CampaignSerializer, LookbookSerializer, PageSerializer


class PageDetailView(generics.RetrieveAPIView):
    serializer_class = PageSerializer
    lookup_field = "slug"
    queryset = Page.objects.filter(is_published=True)


class CampaignListView(generics.ListAPIView):
    serializer_class = CampaignSerializer
    queryset = Campaign.objects.filter(is_active=True)
    pagination_class = None


class LookbookListView(generics.ListAPIView):
    serializer_class = LookbookSerializer
    queryset = Lookbook.objects.filter(is_published=True)


class LookbookDetailView(generics.RetrieveAPIView):
    serializer_class = LookbookSerializer
    lookup_field = "slug"
    queryset = Lookbook.objects.filter(is_published=True)


class SitemapDataView(APIView):
    """URLs for Next.js sitemap generation — excludes facet query strings."""

    def get(self, request):
        from catalog.models import Collection, Product

        products = list(
            Product.objects.filter(status=Product.Status.LIVE).values_list("slug", flat=True)
        )
        collections = list(
            Collection.objects.filter(is_published=True).values_list("slug", flat=True)
        )
        pages = list(Page.objects.filter(is_published=True).values_list("slug", flat=True))
        lookbooks = list(
            Lookbook.objects.filter(is_published=True).values_list("slug", flat=True)
        )
        return Response(
            {
                "products": products,
                "collections": collections,
                "pages": pages,
                "lookbooks": lookbooks,
            }
        )
