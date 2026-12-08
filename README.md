# {PLATFORM} — Multi-Tenant Bakery Pre-Order Platform (Stage 1 Demo)

`{PLATFORM}` is a commission-free pre-order and custom cake platform built with **Next.js 15 (App Router)**, **TypeScript (strict)**, and **Tailwind CSS v4** for Kochi bakeries and destination cafés.

This repository currently runs **Stage 1 (`NEXT_PUBLIC_DATA_MODE=demo`)** using Zod-validated TypeScript tenant packs (`tenants/<slug>/`) and browser-local persistence (`localStorage` + `BroadcastChannel` for instant cross-tab sync between storefront and kitchen).

---

## Local Setup & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Verification Scripts

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # next lint
npm test            # vitest run
npm run build       # next build
```

---

## Demo URLs

| Route | Purpose |
| --- | --- |
| `/` | `{PLATFORM}` landing page with quick links to the demo storefront and kitchen board |
| `/?shop=eroor-demo` | Query-param redirect via `middleware.ts` to `/s/eroor-demo` |
| `/s/eroor-demo` | Eroor Demo Storefront (`Eroor Crumb & Whisk`, `fresh` theme preset) |
| `/s/your-bakery` | Patisserie pitch template (`Your Bakery`, `candy` look, GSAP motion, rolling box builder). All contact details are placeholders marked `REPLACE` in `tenants/your-bakery/config.ts`. |
| `/s/eroor-demo/menu` | Full catalogue with filters, 4 native order styles, `BoxBuilder`, and persistent tray |
| `/s/eroor-demo/custom` | Custom cake enquiry form with compressed photo upload & WhatsApp summary |
| `/s/eroor-demo/order/[code]` | Customer order status & UPI QR / deep-link payment page (generated after checkout, e.g. `/s/eroor-demo/order/ED-...`) |
| `/s/eroor-demo/kitchen` | Mobile-first kitchen board: live orders, payment status, custom quotes, enquiry conversion, pause toggle, and proof KPIs |

> **Tip:** Open `/s/eroor-demo/menu` and `/s/eroor-demo/kitchen` side-by-side in two tabs of the same browser. Orders and custom enquiries placed on the storefront appear immediately on the kitchen board via `BroadcastChannel`.

---

## Data Mode Toggle (`NEXT_PUBLIC_DATA_MODE`)

`lib/repo/index.ts` reads `process.env.NEXT_PUBLIC_DATA_MODE`:

- **`demo` (default / Stage 1 active):**
  - `getShopRepository()` loads Zod-validated tenant configs, products, and copy from `lib/repo/demo-shop.ts`.
  - `getOrderRepository()` stores orders, enquiries, and shop settings in `localStorage` scoped by shop slug (`orders:<slug>`, `enquiries:<slug>`, `settings:<slug>`) and syncs across tabs via `BroadcastChannel`. Tray state is stored in `tray:<slug>`.
- **`live` (Stage 2 Supabase — not yet implemented):**
  - Setting `NEXT_PUBLIC_DATA_MODE=live` currently throws an explicit Stage 2 error in `lib/repo/index.ts` (`Live Supabase repositories are not implemented yet (Stage 2). Set NEXT_PUBLIC_DATA_MODE=demo.`).
  - Stage 2 will swap in Supabase implementations behind the same `ShopRepository` and `OrderRepository` interfaces in `lib/repo/types.ts`.

---

## Under-1-Day New Shop Onboarding Checklist

You can onboard a new bakery tenant on Stage 1 in under a day by following these 7 steps:

1. **Copy a template tenant folder:**
   Duplicate `tenants/your-bakery/` (patisserie look) or `tenants/eroor-demo/` (café look) to `tenants/<your-slug>/` (`config.ts`, `products.ts`, `copy.ts`), plus its images folder under `public/tenants/`. In `your-bakery`, every field to change is marked `REPLACE`.
2. **Edit `tenants/<your-slug>/config.ts`:**
   Update `id`, `slug`, `name`, `tagline`, `orderPrefix`, `themePreset` (`candy` | `heritage` | `fresh`, plus optional `themeOverrides`), `displayFont`, contact/payment details (`whatsapp`, `upiId`, `upiName`, `fssai`, `address`, `area`, `mapsUrl`, `hours`, `instagram`, `swiggyUrl`, `zomatoUrl`), `Asia/Kolkata` scheduling rules (`sameDayCutoff`, `closedDays`, `bookingWindowDays`, `customLeadDays`), `minDeliveryOrderPaise`, `deliveryZones`, `slots`, `occasions`, `categories`, and `boxes`.
   *(All money fields use integer `*Paise` values, e.g. `₹650` = `65000`.)*
3. **Edit `tenants/<your-slug>/products.ts`:**
   Add the shop's catalogue using integer `pricePaise`, `orderStyle` (`box` | `options` | `simple` | `enquiry`), `leadHours`, `allergens`, `eggless`/`veg` flags, `options` / `boxGroup`, and `shape`/`bg` tokens.
4. **Edit `tenants/<your-slug>/copy.ts`:**
   Update storefront hero copy, section headings, delivery-app fallback copy, custom cake page text, paused banner, and footer note.
5. **Register the shop in `lib/repo/demo-shop.ts`:**
   Import `config`, `products`, and `copy` from `@/tenants/<your-slug>/*` and add a `<your-slug>` entry to the `TENANTS` map (validated at load via `ShopConfigSchema` and `ProductSchema`).
6. **Verify locally:**
   Run `npm run typecheck && npm run lint && npm test && npm run build`.
7. **Deploy:**
   Deploy the Next.js app (e.g., Vercel or `npm run build && npm run start`) with `NEXT_PUBLIC_DATA_MODE=demo` and share `/s/<your-slug>`.

---

## Placeholder Fields Required Before Going Live With a Real Shop

`tenants/eroor-demo/` intentionally uses non-production placeholder data (`Eroor Crumb & Whisk`, prefix `ED`). Replace **all** of the following before launching a real bakery:

- **Shop identity:** Real bakery `name`, `tagline`, `slug`, and `orderPrefix`.
- **Location & hours:** Real street `address`, `area`, `mapsUrl`, and `hours`.
- **Compliance:** Real `fssai` registration number.
- **Contact & social:** Real WhatsApp Business number (`whatsapp` in `91XXXXXXXXXX` format), `instagram`, and optional `swiggyUrl` / `zomatoUrl`.
- **Payments:** Real merchant `upiId` and `upiName`.
- **Menu & pricing:** Real products, box sizes, customisable option deltas, delivery zones, minimum order thresholds, and verified INR prices in integer paise.
- **Photography:** Real WebP product and hero images to replace the Stage 1 neutral `ShapePlaceholder` (`product.shape` + `product.bg`) visuals.
