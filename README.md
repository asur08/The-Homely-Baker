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
| `/` | Landing page for home bakers (see `DESIGN.md`); links to the sample order page in demo mode |
| `/?shop=eroor-demo` | Query-param redirect via `middleware.ts` to `/s/eroor-demo` |
| `/s/eroor-demo` | Eroor Demo Storefront (`Eroor Crumb & Whisk`, `fresh` theme preset) |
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
- **`live` (Supabase):**
  - `lib/repo/supabase.ts` implements the same `ShopRepository` and `OrderRepository` interfaces (`lib/repo/types.ts`) on the public anon key (`lib/supabase-client.ts`); row-level security in `supabase/migrations/` protects every shop's data.
  - Customers place orders and enquiries through the server routes `/api/shops/<slug>/orders|enquiries` (service role, server only). Customer order and feedback lookups need the order link's `?k=` token.
  - If `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` is missing, `lib/repo/index.ts` throws `Live mode needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY. See .env.example.`

### Live mode

1. Create a Supabase project.
2. `npx supabase link --project-ref <your-project-ref>`
3. `npx supabase db push`
4. Fill `.env.local` (copy `.env.example`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
5. `npm run seed`
6. `NEXT_PUBLIC_DATA_MODE=live npm run dev`

> **Before any pilot:** the live path must pass the manual live check in `docs/superpowers/plans/2026-12-10-home-bakers-plan1-foundation.md` (Task 8, Step 5): place a pickup order, confirm the `orders` row and its total, open the success screen's `?k=` link, and check that a changed `k` shows "not found".

### Live mode: baker login

Bakers log in with a one-time code at `/login`, set up their shop at `/signup` (five short screens) and then run it from `/s/<their-link>/kitchen`, which only their own login can open. In demo mode none of this is needed: the kitchen opens without login and the Menu and Settings tabs are read-only.

1. In Supabase → **Authentication → Sign In / Providers**, turn on **Phone** and connect an SMS provider. Indian SMS needs DLT-registered templates, so start that registration early.
2. Turn on **Email** and edit the "Magic Link" email template so it shows the code: include `{{ .Token }}`. This is the fallback until SMS is ready.
3. In **Authentication → URL Configuration**, set the Site URL to the deployed domain (e.g. `https://www.example.com`) and add the redirect URLs `https://www.example.com/auth/callback`, `https://example.com/auth/callback` and, for Vercel previews, `https://*-<team>.vercel.app/**`.
   - **Google sign-in** (the "Continue with Google" button on `/login` and `/signup`): in Google Cloud → **Google Auth Platform**, fill in the app name and support email, then under **Clients** create a **Web application** client. Add the site's addresses under *Authorised JavaScript origins* and `https://<project-ref>.supabase.co/auth/v1/callback` under *Authorised redirect URIs*. Paste the client ID and secret into Supabase → **Authentication → Sign In / Providers → Google**, then publish the app under **Audience** so anyone can sign in. The code sends people back through `/auth/callback`, which lands existing bakers in their kitchen and new ones on `/signup`.
4. Run `npx supabase db push` to add migrations `0004_accounts_menu.sql` (shop creation, sold-out days) and `0005_order_edit_safety.sql` (safe order edits).
5. Manual check:
   - sign up on phone A, then log in on phone B with the same number: you see the kitchen;
   - log in with another number and open the first shop's kitchen: you see "no access";
   - mark an item "Sold out today" in the Menu tab: today greys out for that item in checkout.

### Stage B: customer order link

1. Run `npx supabase db push` to add `0006_slot_availability.sql` (checkout reads how full each slot is, as counts only).
2. Set `NEXT_PUBLIC_SITE_URL` to the deployed address (used by the sitemap and the kitchen's Share tab).
3. **Personal links** (optional, e.g. `amma.example.com`):
   - add the domain to the Vercel project, plus the wildcard `*.example.com` (Vercel asks for its nameservers for wildcard domains);
   - set `NEXT_PUBLIC_ROOT_DOMAIN=example.com` and redeploy;
   - customer pages then live on `<shop>.example.com`; login, sign-up and the kitchen stay on `example.com`. Without the setting everything keeps working on `/s/<shop>`.
4. **Order alerts:** in the kitchen tap "Turn on order alerts" once per phone. Alerts and the chime work while the kitchen page is open; "Add to Home screen" makes it open like an app.
5. **Malayalam:** the customer pages have an English / മലയാളം switch. The Malayalam words are a first draft: ask a native speaker to check `lib/i18n/dictionary.ts` before the pilot.
6. Manual check: set a cancellation policy in Settings and confirm checkout needs the tick; fill a slot and confirm checkout greys it out; change an order's status in the kitchen and watch the customer page update within 30 seconds.

### Shop designs

Ten designs live in `lib/themes.ts` (colours, typefaces, corner shapes and shadow). Bakers pick one at sign-up and can change it in the kitchen Settings tab. `/themes` shows all ten; in demo mode "Try it" opens the demo shop in that design until "Stop preview".

### Stage C: photos and safety

1. Run `npx supabase db push` to add:
   - `0007_rate_limits.sql`: per-address and per-shop limits (10 orders per address per 10 minutes, 300 per shop per hour; enquiries, uploads and sign-ups too). Addresses are stored only as a short hash.
   - `0008_money_checks.sql`: the database refuses unknown statuses, negative money and a deposit above the total or quote.
   - `0009_photo_storage.sql`: the public `photos` storage bucket (2 MB, JPEG/PNG/WebP). On a project without Storage the migration does nothing; then create the bucket by hand with those settings.
2. Photos: customers' reference photos and bakers' menu photos are shrunk on the phone, then uploaded with a one-time link from `POST /api/shops/<slug>/uploads`. Orders only accept photo links into that shop's own storage folder.
3. Safety headers (frame blocking, no-referrer on order pages and more) live in `lib/security-headers.ts`.
4. Every push and pull request runs `npm test`, `npm run typecheck`, `npm run lint` (no warnings allowed) and `npm run build` on GitHub Actions (`.github/workflows/ci.yml`).
5. Terms and Privacy pages are at `/terms` and `/privacy`. They are plain-language drafts: replace `{SUPPORT_CONTACT}` and have a lawyer check them before public launch.
6. Manual check: attach a reference photo to a custom-cake request and see it on the kitchen card; place 11 orders quickly from one phone and see the 11th refused with "Too many tries".

### Stage D: customers, money and insights

1. Run `npx supabase db push` to add `0010_books_and_bestsellers.sql`: staff-only `expenses` and `product_costs` tables, and `get_bestsellers()` (the public "Bestseller" list: ids only).
2. New kitchen tabs:
   - **Customers**: everyone who ordered or asked, grouped by WhatsApp number, with order count, spend, last order and favourite item, plus "Coming up in the next 14 days" birthdays and anniversaries with a ready-written WhatsApp message.
   - **Money**: one month at a time (by hand-over date): orders, money booked and collected, deposits still owed (with names and a Remind button), cancellations, best sellers, hand-typed expenses, and profit = collected minus expenses. Download as CSV.
   - **Insights**: best and slow sellers, busy and quiet months and weekdays, profit per item (from costs the baker types in), repeat customers, cancellations and how full each slot gets.
3. Checkout asks (optionally) "Is this for a birthday or anniversary? Remind me next year", with the person's name, date and a consent tick. It is saved on the order.
4. Menus tag a shop's top 3 items as "Bestseller" (last 90 days, at least 3 sold, cancelled orders left out; `lib/bestsellers.ts`). Slow sellers are never shown to customers.
5. Manual check: the Customers tab shows a repeat customer and an upcoming birthday; the Money tab's totals match a hand count for a test month.

---

## Under-1-Day New Shop Onboarding Checklist

You can onboard a new bakery tenant on Stage 1 in under a day by following these 7 steps:

1. **Copy the demo tenant folder:**
   Duplicate `tenants/eroor-demo/` to `tenants/<your-slug>/` (`config.ts`, `products.ts`, `copy.ts`).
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
- **Photography:** Real WebP product and hero images to replace the neutral `ShapePlaceholder` (`product.shape` + `product.bg`) visuals.

**Demo photo origin:** `public/tenants/eroor-demo/images/*.webp` are used on the demo shops.
TODO (owner): write down where these photos came from and that we may use them. Until then, do not reuse them for a real shop.
