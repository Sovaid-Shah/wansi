# Wansi

Women clothing ecommerce — Django 5 + DRF API, Next.js storefront.

## Quick start (localhost)

```bash
# API
source .venv312/bin/activate
cd backend && python manage.py migrate && python manage.py seed_demo --refresh-images && python manage.py runserver 8000

# Web (other terminal)
cd web && npm install && npm run dev
```

- Store: http://127.0.0.1:3005 (use 3005 if 3000 is taken)
- **Admin panel:** http://127.0.0.1:3005/admin — `admin` / `admin123` (orders, products, stock, customers, discounts, delivery zones, home hero, pages)
- Raw data admin (Django): http://127.0.0.1:8000/admin
- API: http://127.0.0.1:8000/api/v1/ (proxied via Next at `/api/v1`)
- Demo discount code: `WELCOME10` (10% off over Rs. 3,000)

`seed_demo --refresh-images` swaps the old flat-colour placeholders for fabric-print images and
adds two weeks of demo orders (skipped if orders already exist; `--no-orders` to skip).

## What's where

| Shopper | Staff |
|---------|-------|
| Home, New In (`/shop`), collections with filters & sort, search | Dashboard: revenue, to-fulfil, low stock, best sellers |
| Product page: gallery, colour/size, size guide, wishlist | Orders: status flow (stock returns on cancel), courier + tracking, WhatsApp/call, packing slip |
| Bag drawer + bag page, checkout with COD, city delivery quote, discount codes | Products: create/edit, photos, sizes × colours, SEO preview, duplicate, archive |
| Order confirmation, track order (number + phone) | Inventory: +/- and exact stock; Customers grouped by phone |
| Account: orders, saved addresses, profile; wishlist synced when signed in | Discounts, delivery zones, home hero campaigns, help pages |

## Tests

```bash
make backend-test
cd web && npm test -- --run
# with both servers up:
cd web && npx playwright test
```

## Deploy (Neon + Render + Vercel)

Full steps: [`docs/DEPLOY.md`](docs/DEPLOY.md)

Order: Neon DB → push GitHub → Render API → Vercel store → fix CORS on Render.

## Stack notes

- Design system: `design-system/wansi/MASTER.md` (plum/ivory, Cormorant Garamond + Jost, traced logo)
- Auth: DRF token (`Authorization: Token …`), stored in the browser; customers and staff share `/api/v1/auth/login/`. Staff API lives under `/api/v1/staff/` and requires `is_staff`.
- SEO keyword bank: `seo/keyword-bank.md`
- Meilisearch optional: `docker compose --profile scale up meilisearch`
