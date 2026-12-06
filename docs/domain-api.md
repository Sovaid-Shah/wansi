# Wansi Domain Model & API Contract

Base URL: `http://127.0.0.1:8000/api/v1/`

## Models

### Product
- id, title, slug, short_description, description
- status: draft | live | hidden
- fabric, piece_count (1|2|3), season, occasion, silhouette
- seo_title, seo_description, canonical_path
- collections M2M, created_at, updated_at

### Variant
- id, product FK, sku (unique), size, color, color_hex
- price, compare_at_price, stock, is_active
- image (optional override)

### ProductImage
- product FK, url/path, alt, sort_order

### Collection
- title, slug, description, seo_*, hero_image, is_published, sort_order
- products M2M through CollectionProduct(sort)

### Cart / CartItem
- cart_key (cookie/session), items: variant + qty

### Order / OrderItem
- order_number, status pipeline
- customer name, phone, email, address, city, area
- payment_method: cod | prepaid
- idempotency_key (unique)
- subtotal, shipping_fee, total, tracking_number

### ShippingZone
- city/area pattern, fee, free_over

### Coupon (phase E)
- code, percent/fixed, active window

## Endpoints

| Method | Path | Notes |
|--------|------|-------|
| GET | `/products/` | Slim card fields; filters: collection, fabric, color, size, in_stock, season; page size 24 |
| GET | `/products/{slug}/` | Full PDP + variants + images + related ids |
| GET | `/collections/` | Published list |
| GET | `/collections/{slug}/` | Detail + paginated products |
| GET | `/search/?q=` | FTS |
| GET/POST/PATCH/DELETE | `/cart/` | Cookie `wansi_cart` |
| POST | `/checkout/` | COD; header `Idempotency-Key` |
| GET | `/orders/{order_number}/` | Confirmation lookup |
| GET | `/shipping/quote/?city=` | Fee quote |

### Slim product card JSON
```json
{
  "id": 1,
  "slug": "embroidered-khaddar-2pc",
  "title": "Embroidered Khaddar 2 Piece",
  "price": "7990.00",
  "compare_at_price": null,
  "primary_image": "/media/...",
  "colors": [{"name": "Blue", "hex": "#1E3A5F"}],
  "in_stock": true
}
```

### Error shape
```json
{"error": {"code": "out_of_stock", "message": "Variant unavailable", "fields": {}}}
```
