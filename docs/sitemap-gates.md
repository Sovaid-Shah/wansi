# Storefront / Admin Sitemap & Launch Gates

## Storefront routes

| Route | Purpose |
|-------|---------|
| `/` | Home — brand hero, New In, category gateways, COD trust |
| `/collections` | All collections |
| `/collections/[slug]` | PLP + filters |
| `/products/[slug]` | PDP |
| `/cart` | Cart |
| `/checkout` | Guest COD checkout |
| `/order/[orderNumber]` | Confirmation |
| `/search` | Search results |
| `/guides/[slug]` | SEO guides |
| `/lookbooks/[slug]` | Lookbooks (E) |
| `/size-guide` | Size charts |
| `/shipping` `/returns` `/about` `/contact` | Trust pages |
| `/wishlist` | Wishlist (E) |

## Admin (Django)

| Area | Purpose |
|------|---------|
| `/admin/` | Unfold/Django admin |
| Products / Variants / Images | Catalog |
| Collections | Merch |
| Orders | Fulfillment pipeline |
| Shipping zones | Fees |
| CMS / Pages | Content |
| Coupons | Phase E |

## Acceptance criteria (MVP)

- [ ] Browse + filter + PDP + cart + COD order works on localhost
- [ ] Admin can CRUD products/variants/stock
- [ ] pytest + Vitest + Playwright green
- [ ] LCP/CLS budgets respected on home + PDP
- [ ] Unique title/meta; Product JSON-LD; sitemap

## Perf / UX gates

See plan §4.1–4.2. Localhost perfect = plan §8.2 checklist.
