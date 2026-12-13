# Wansi Design System — Master

> Source of truth for the storefront and admin panel. Implemented in `web/src/app/globals.css`.
> Page files in `pages/` only list deviations; today there are none beyond what's noted there.

**Updated:** 2026-12-13 (full-bleed gallery redesign)
**Direction:** Editorial, calm, product-first — the feel of a Pakistani women's fashion house: ivory pages, a single deep plum taken from the logo, serif headlines, thin uppercase navigation, big portrait imagery. Inspired by the category leaders, not copied from any of them.

**Dials:** ENERGY 2 / RHYTHM 3 / MOTION 2. Gallery language borrowed from the category (edge-to-edge imagery, header floating over the hero, gutterless image tiles). Wansi's own voice stays: Cormorant serif headlines, plum + ivory, and the logo pill as the one repeated motif.

---

## Brand assets

The wordmark is traced from `brand/source/logo-sheet.jpg`. The flute-shaped pill **is the "i"** — never set "WANSI" in a font next to it.

| File | Use |
|------|-----|
| `web/public/brand/logo-plum.svg` | Primary, on ivory/white |
| `web/public/brand/logo-ivory.svg` | On plum / dark photography |
| `web/public/brand/logo-ink.svg` | One-colour print, packing slips |
| `web/public/brand/logo-plum-plain.svg` | Tight spaces (no ® mark) |
| `web/public/brand/mark-pill.svg` | The pill alone |
| `web/public/icon.svg` | Favicon / app icon (ivory pill on plum) |
| `logo-navy/gold/silver.svg` | Kept for campaigns; same corrected geometry |

- Clear space ≥ the pill's width on every side. Minimum height 22px on screen.
- Use the `<Logo tone="plum|ivory|ink" height={…} />` component; don't hand-place the SVG.

## Colour

| Token | Hex | Role |
|-------|-----|------|
| `--ivory` | `#FBF8F4` | Page background |
| `--paper` | `#FFFFFF` | Cards, summaries, admin panels |
| `--sand` / `--sand-deep` | `#F3EDE5` / `#E9E0D4` | Image placeholders, service strip, hover fills |
| `--ink` | `#1C1A1D` | Text (16.3:1 on ivory) |
| `--ink-soft` | `#5B5560` | Secondary text (6.8:1) |
| `--ink-faint` | `#6F6974` | Meta text (5.0:1) |
| `--line` / `--line-strong` | `#E6DDD2` / `#CFC3B5` | Hairlines, input borders |
| `--plum` | `#4A1942` | Brand + primary buttons (from logo sheet) |
| `--plum-deep` | `#33102D` | Hover, footer, admin sidebar |
| `--plum-tint` | `#F4EBF1` | Selected states, soft bands |
| `--gold` | `#BB9459` | Ornament + text **on dark only** (6.0:1 on plum-deep) |
| `--gold-text` | `#8A6534` | Gold-ish eyebrow text on light (5.0:1) |
| `--sale` | `#A3302A` | Sale prices and badges |
| `--success/-warning/-danger/-info` (+ `-tint`) | — | Status pills, toasts, alerts |

Rules: one accent (plum) per view; gold is decoration, never a button. Product imagery provides the colour.

## Typography

- **Display:** Cormorant Garamond 400/500/600 (+ italic) — headlines, prices in hero, section titles.
- **Body/UI:** Jost 300–600 — geometric like the wordmark; 15px base, 1.6 line height.
- **Eyebrow / nav / buttons:** Jost 11–12px, uppercase, 0.18–0.22em tracking (`.eyebrow`, `.btn`).
- Sizes: H1 42–56px (hero 52–84px), H2 34–44px, body 14–16px, meta 12–13px. Never below 11px.

## Components (in code)

- Buttons: `.btn` + `.btn-primary | .btn-dark | .btn-outline | .btn-light | .btn-ghost-light` — square corners, 48px tall (40px in admin).
- Inputs: `.field` + `.field-label` — square, 48px, plum focus ring, `aria-invalid` turns the border red.
- Section title: `<SectionTitle title subtitle align action />`, left-aligned with the pill marker (centre only for single statements).
- Product name: `.product-name` (Jost 12px, uppercase, 0.1em). Never the serif.
- Hero: `<HeroCarousel slides />`, cross-fade, pause button, off under reduced motion, hover/focus pauses.
- PDP extras: city delivery estimate (uses the checkout shipping quote), sticky mobile add-to-bag bar, share, recently viewed (slug/title/image only, no stored prices).
- Newsletter: footer form posts to `/api/v1/newsletter/` (idempotent, 10/hour per client).
- Icons: `components/Icon.tsx` — single thin-line set (1.5 stroke). No emoji.
- Product card: 3:4 image, hover swaps to the second photo, wishlist heart, sale/sold-out tags, fabric · pieces eyebrow, colour dots.

## Layout & motion

- Max width 1280px (`max-w-7xl`), 16px gutters mobile / 32px desktop. Section rhythm 80–96px.
- Header: slim plum announcement bar, then ONE row: nav left (xl+, mega menus) or hamburger drawer, logo centred, search/account/wishlist/bag right. On the home page it floats transparent over the hero (ivory logo, white icons, ink scrim for contrast) and turns solid ivory after 24px of scroll; elsewhere it is solid and sticky.
- Home rhythm: full-viewport hero carousel → gutterless category tiles → left-aligned New arrivals with tabs → two mirrored editorial bands → sale rail → oversized fabric links → lookbook → service strip → footer with newsletter. Adjacent sections never repeat a composition.
- Collection pages: cover-image banner with the title bottom-left, sticky filter bar, 4-up grid at xl.
- Identity motif: `.pill-mark` (the wordmark's flute pill) starts left-aligned section titles; the hero's slide markers are pills too. No diamonds, no ornaments.
- Motion: 200–320ms `cubic-bezier(.22,1,.36,1)`; fades, slide-in drawers, slow 700ms image zoom on hover. Everything collapses under `prefers-reduced-motion`.

## Admin panel

Same tokens, denser: plum-deep sidebar with ivory logo, `#F7F4EF` canvas, white cards with 1px hairlines, uppercase 11px table headers, status pills (`StatusBadge`), toasts bottom-right. Lives at `/admin` on the storefront.

## Anti-patterns

- Em dashes in any text; generic CTAs (Shop now, Explore); invented stats, reviews or social links.
- Rounded "SaaS" cards, drop-shadow stacks, gradients on UI chrome, purple-to-pink gradients.
- Competitor names, logos or copy in anything public.
- Placeholder-only labels, colour-only status, hover-only actions on touch.

## Pre-delivery checklist

- [ ] Text ≥ 4.5:1 (tokens above already pass on ivory, sand and white)
- [ ] Visible focus (2px plum outline) on every control; 44px touch targets
- [ ] Labels on all inputs; errors next to the field
- [ ] 375 / 768 / 1024 / 1440 checked; no horizontal scroll
- [ ] `prefers-reduced-motion` respected
