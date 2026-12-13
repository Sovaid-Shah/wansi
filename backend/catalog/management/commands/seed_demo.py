from decimal import Decimal
from io import BytesIO

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from PIL import Image

from catalog.models import Collection, Product, ProductImage, Variant
from cms.models import Campaign, Coupon, Lookbook, Page
from shipping.models import ShippingZone


from ._fabric import fabric_image
from ._stock_photos import PRODUCT_PHOTOS, fetch_jpeg


def swatch(color, name, seed=0, detail=False):
    return ContentFile(fabric_image(color, seed=seed, detail=detail), name=name)


def attach_photos(product, slug, title, color, hex_c, *, force: bool):
    """Prefer real garment photos; fall back to fabric swatches if download fails."""
    if force:
        for old in product.images.all():
            old.image.delete(save=False)
            old.delete()
    if product.images.exists():
        return

    urls = PRODUCT_PHOTOS.get(slug)
    saved = False
    if urls:
        try:
            primary, detail = urls
            img = ProductImage(product=product, alt=f"{title} — front", is_primary=True, sort_order=0)
            img.image.save(f"{slug}.jpg", fetch_jpeg(primary, f"{slug}.jpg"), save=True)
            img2 = ProductImage(product=product, alt=f"{title} — detail", is_primary=False, sort_order=1)
            img2.image.save(f"{slug}-detail.jpg", fetch_jpeg(detail, f"{slug}-detail.jpg"), save=True)
            saved = True
        except Exception as exc:  # noqa: BLE001 — demo seed must continue
            product.images.all().delete()
            print(f"  stock photo failed for {slug}: {exc}")

    if not saved:
        seed = sum(map(ord, slug))
        img = ProductImage(product=product, alt=f"{title} in {color}", is_primary=True, sort_order=0)
        img.image.save(f"{slug}.jpg", swatch(hex_c, f"{slug}.jpg", seed), save=True)
        img2 = ProductImage(product=product, alt=f"{title} fabric detail", is_primary=False, sort_order=1)
        img2.image.save(f"{slug}-detail.jpg", swatch(hex_c, f"{slug}-detail.jpg", seed, True), save=True)


class Command(BaseCommand):
    help = "Seed demo catalog, shipping, CMS for localhost"

    def add_arguments(self, parser):
        parser.add_argument(
            "--refresh-images",
            action="store_true",
            help="Replace product images with free stock garment photos (Pexels/Unsplash).",
        )
        parser.add_argument(
            "--with-orders",
            action="store_true",
            help="Also create fake WNDEMO orders (off by default).",
        )

    def handle(self, *args, **options):
        User = get_user_model()
        admin = User.objects.filter(username__in=["admin", "admin@wansi.pk"]).first()
        if admin is None:
            admin = User.objects.create_superuser("admin@wansi.pk", "admin@wansi.pk", "Wansi123@")
            self.stdout.write("Created admin@wansi.pk")
        else:
            admin.username = "admin@wansi.pk"
            admin.email = "admin@wansi.pk"
            admin.is_staff = True
            admin.is_superuser = True
            admin.set_password("Wansi123@")
            admin.save()
            self.stdout.write("Updated admin@wansi.pk")

        zones = [
            ("Karachi", "Karachi", Decimal("200"), Decimal("5000")),
            ("Lahore", "Lahore", Decimal("250"), Decimal("5000")),
            ("Islamabad", "Islamabad", Decimal("300"), Decimal("5000")),
            ("Default", "Default", Decimal("350"), Decimal("7000")),
        ]
        for name, city, fee, free in zones:
            ShippingZone.objects.update_or_create(
                city=city, defaults={"name": name, "fee": fee, "free_over": free, "is_active": True}
            )

        collections = {}
        for i, (title, slug) in enumerate(
            [
                ("Ready to Wear", "ready-to-wear"),
                ("Unstitched", "unstitched"),
                ("Accessories", "accessories"),
                ("Sale", "sale"),
            ]
        ):
            c, _ = Collection.objects.update_or_create(
                slug=slug,
                defaults={
                    "title": title,
                    "intro": f"Shop {title.lower()} from Wansi. Cash on delivery across Pakistan.",
                    "description": (
                        f"{title} for women who want fabric you can feel and cuts that move. "
                        f"Browse piece counts, colours, and seasonal edits — then pay COD at the door."
                    ),
                    "seo_title": f"{title} for Women Online in Pakistan | Wansi",
                    "seo_description": f"Shop {title} at Wansi. PKR pricing, COD available.",
                    "is_published": True,
                    "sort_order": i,
                },
            )
            collections[slug] = c

        demo = [
            ("Embroidered Khaddar 2 Piece", "embroidered-khaddar-2pc", "khaddar", 2, "winter", "#1E3A5F", "Navy", Decimal("7990")),
            ("Printed Lawn 3 Piece", "printed-lawn-3pc", "lawn", 3, "summer", "#C4A484", "Beige", Decimal("5990")),
            ("Solid Linen Shirt", "solid-linen-shirt", "linen", 1, "summer", "#FFFFFF", "White", Decimal("4590")),
            ("Velvet Embroidered Suit", "velvet-embroidered-suit", "velvet", 2, "winter", "#4A0E0E", "Maroon", Decimal("12990")),
            ("Cotton Dupatta", "cotton-dupatta", "cotton", 1, "all", "#E8B4B8", "Blush", Decimal("1990")),
            ("Cambric Co-ord Set", "cambric-coord-set", "cambric", 2, "summer", "#2F4F4F", "Teal", Decimal("6990")),
            ("Dobby Jacquard 3 Piece", "dobby-jacquard-3pc", "jacquard", 3, "winter", "#1C1917", "Black", Decimal("8990")),
            ("Chiffon Party Shirt", "chiffon-party-shirt", "chiffon", 1, "festive", "#6B2D5C", "Plum", Decimal("5490")),
            ("Karandi Printed Suit", "karandi-printed-suit", "karandi", 2, "winter", "#8B7355", "Brown", Decimal("6490")),
            ("Organza Dupatta", "organza-dupatta", "organza", 1, "festive", "#F5F5F5", "Ivory", Decimal("2490")),
        ]

        for title, slug, fabric, pieces, season, hex_c, color, price in demo:
            p, _ = Product.objects.update_or_create(
                slug=slug,
                defaults={
                    "title": title,
                    "short_description": f"{pieces}-piece {fabric} for everyday and gatherings.",
                    "description": (
                        f"{title} in {fabric}. Includes clear piece breakdown, soft hand-feel, "
                        f"and a cut made for Pakistani wardrobes. Care: gentle wash, low iron. "
                        f"Cash on delivery available."
                    ),
                    "status": Product.Status.LIVE,
                    "fabric": fabric,
                    "piece_count": pieces,
                    "season": season,
                    "occasion": "everyday" if season != "festive" else "festive",
                    "seo_title": f"{color} {fabric.title()} {pieces} Piece for Women | Wansi",
                    "seo_description": f"Buy {title} online in Pakistan. COD available.",
                    "is_featured": True,
                },
            )
            p.collections.clear()
            if fabric in ("cotton", "organza"):
                p.collections.add(collections["accessories"])
            elif pieces == 3 or fabric in ("lawn", "jacquard"):
                p.collections.add(collections["unstitched"])
            else:
                p.collections.add(collections["ready-to-wear"])
            if price < 5000:
                p.collections.add(collections["sale"])

            for size in ["S", "M", "L"]:
                stock = 0 if (slug == "velvet-embroidered-suit" and size == "S") else 12
                Variant.objects.update_or_create(
                    sku=f"{slug.upper()}-{color[:3].upper()}-{size}",
                    defaults={
                        "product": p,
                        "size": size,
                        "color": color,
                        "color_hex": hex_c,
                        "price": price,
                        "compare_at_price": price + Decimal("1000") if "sale" in [c.slug for c in p.collections.all()] else None,
                        "stock": stock,
                        "is_active": True,
                    },
                )

            attach_photos(
                p, slug, title, color, hex_c, force=bool(options.get("refresh_images"))
            )

        Page.objects.update_or_create(
            slug="size-guide",
            defaults={
                "title": "Size Guide",
                "body": "Measure bust, waist, hip in inches. S 34/28/36 · M 36/30/38 · L 38/32/40. When between sizes, size up for khaddar and velvet.",
                "seo_title": "Women Clothing Size Guide | Wansi",
                "seo_description": "Eastern wear size chart for Wansi pret and unstitched.",
                "is_published": True,
            },
        )
        Page.objects.update_or_create(
            slug="shipping",
            defaults={
                "title": "Shipping & COD",
                "body": (
                    "Cash on delivery across Pakistan via wansi.pk. "
                    "Free delivery over the city threshold. Typical 2–5 working days. "
                    "Need help? care@wansi.pk."
                ),
                "seo_title": "Shipping & Cash on Delivery | Wansi",
                "is_published": True,
            },
        )
        Page.objects.update_or_create(
            slug="returns",
            defaults={
                "title": "Returns",
                "body": "Unworn items with tags within 7 days. Sale items final unless defective.",
                "is_published": True,
            },
        )
        Page.objects.update_or_create(
            slug="about",
            defaults={
                "title": "About Wansi",
                "body": (
                    "Wansi (wansi.pk) is a women clothing label built for fabric honesty, "
                    "calm elegance, and COD-first shopping in Pakistan. "
                    "Questions? Email care@wansi.pk."
                ),
                "is_published": True,
            },
        )
        Page.objects.update_or_create(
            slug="unstitched-vs-pret",
            defaults={
                "title": "Unstitched vs Ready to Wear",
                "body": (
                    "Choose pret when you want a finished silhouette tonight. "
                    "Choose unstitched when you want your own tailor and a longer wear life. "
                    "Wansi stocks both — filter by fabric and piece count, then pay COD."
                ),
                "seo_title": "Unstitched vs Ready to Wear | Wansi Guide",
                "is_published": True,
            },
        )

        Coupon.objects.update_or_create(
            code="WELCOME10",
            defaults={"percent_off": 10, "min_subtotal": Decimal("3000"), "is_active": True},
        )

        Campaign.objects.update_or_create(
            slug="winter-edit",
            defaults={
                "title": "Winter Edit",
                "headline": "The Winter Edit",
                "support_line": "Khaddar, karandi and velvet in deep, quiet colours. Cash on delivery across Pakistan.",
                "cta_label": "Shop ready to wear",
                "cta_href": "/collections/ready-to-wear",
                "is_active": True,
                "sort_order": 0,
            },
        )

        Lookbook.objects.update_or_create(
            slug="winter-blues",
            defaults={
                "title": "Winter Blues",
                "body": "Navy khaddar and teal co-ords for city days.",
                "is_published": True,
                "product_slugs": ["embroidered-khaddar-2pc", "cambric-coord-set"],
            },
        )

        if options.get("with_orders"):
            self._demo_orders()

        self.stdout.write(self.style.SUCCESS("Demo seed complete"))

    def _demo_orders(self):
        """A fortnight of sample COD orders so the admin dashboard has something to show."""
        import random
        from datetime import timedelta

        from django.utils import timezone

        from orders.models import Order, OrderEvent, OrderItem

        if Order.objects.exists():
            return
        rnd = random.Random(7)
        people = [
            ("Ayesha Khan", "03001234567", "Karachi"),
            ("Hira Malik", "03211234567", "Lahore"),
            ("Sana Javed", "03331234567", "Islamabad"),
            ("Mahnoor Ali", "03451234567", "Karachi"),
            ("Fatima Raza", "03121234567", "Multan"),
            ("Zara Sheikh", "03011234567", "Lahore"),
        ]
        flow = ["placed", "confirmed", "packed", "shipped", "delivered"]
        variants = list(Variant.objects.filter(stock__gt=2).select_related("product"))
        now = timezone.now()
        for n in range(14):
            name, phone, city = rnd.choice(people)
            picks = rnd.sample(variants, k=rnd.randint(1, 2))
            subtotal = sum(v.price for v in picks)
            fee = Decimal("0") if subtotal >= 5000 else Decimal("250")
            stage = flow[min(len(flow) - 1, max(0, (n // 3)))] if n % 7 else "cancelled"
            order = Order.objects.create(
                order_number=f"WNDEMO{n:04d}",
                idempotency_key=f"demo-{n}",
                customer_name=name,
                customer_phone=phone,
                address_line=f"House {rnd.randint(1, 200)}, Street {rnd.randint(1, 30)}",
                city=city,
                subtotal=subtotal,
                shipping_fee=fee,
                total=subtotal + fee,
                status=stage,
                courier="TCS" if stage in ("shipped", "delivered") else "",
                tracking_number=f"TCS{rnd.randint(10**8, 10**9)}" if stage in ("shipped", "delivered") else "",
            )
            Order.objects.filter(pk=order.pk).update(created_at=now - timedelta(days=13 - n, hours=rnd.randint(0, 9)))
            for v in picks:
                OrderItem.objects.create(
                    order=order, variant=v, title=v.product.title, sku=v.sku, size=v.size,
                    color=v.color, unit_price=v.price, quantity=1, line_total=v.price,
                )
            steps = flow[: flow.index(stage) + 1] if stage in flow else ["placed", "cancelled"]
            for st in steps:
                OrderEvent.objects.create(order=order, status=st)
        self.stdout.write("Created demo orders")
