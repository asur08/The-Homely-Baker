# Product Requirements Document (PRD): `{PLATFORM}` — Pre-Order Platform for Kochi Bakeries

**Owner:** Anand (Common Man Ventures)  
**Brand Placeholder:** `{PLATFORM}` (shortlist: *Kothi*, *Pothi*, *Vilambu*, *Thattu*)  
**Selected Approach:** Approach A — 1-Week Pitch-First Demo (Stage 1), followed by Pilot Hardening (Stage 2) and Proof & Motion Polish (Stage 3)  
**Runtime Environment:** Antigravity workspace (`AGENTS.md`), Next.js 15 (App Router) + TypeScript (strict) + Tailwind CSS v4 + Vercel + Supabase (Stage 2)

---

## 1. Executive Summary & Positioning

Kochi bakeries and destination cafés currently handle planned, high-margin orders (custom cakes, gift boxes, festive hampers, daily limited-batch reservations) via Instagram DMs and phone calls. This causes slow back-and-forth on lead times and pricing, missed messages, messy kitchen prep, and no structured customer list. Swiggy and Zomato charge ~18–25% commission and own the customer.

`{PLATFORM}` provides a single multi-tenant codebase where each shop gets its own commission-free pre-order site:
- **Runs alongside Swiggy/Zomato, never against them:** Every storefront can display "Want it in 30 minutes? Order on Swiggy / Zomato" links for impulse delivery while capturing planned orders directly.
- **Owner pitch:** *"Your DMs, but they fill themselves in."*
- **Pilot target (Shop #1):** A destination café-bakery in Eroor, Tripunithura known for macarons, mini cheesecakes (e.g., Milo/Biscoff style), wheat cinnamon rolls, and customised cakes where customers drive there on purpose ("reserve before you visit"). **No real shop name, branding, menu, or prices are used until the owner signs on**—Stage 1 ships a fictional sample tenant (`eroor-demo`, *Eroor Crumb & Whisk*).

---

## 2. Business Model & Engineering Constraints

| Business Constraint | Engineering Consequence |
| :--- | :--- |
| **Pricing:** ₹12,000 setup (₹10,000 for first 3 shops) + ₹1,500/month (ex-GST) | Hosting/infra cost per shop must stay near ₹0 on Vercel + Supabase free/low tiers. |
| **60-day trial with ROI review** | Built-in **Proof Tracking** from Day 1: confirmed orders, booked ₹ value, collected ₹, enquiry-to-order conversion, and a 60-day owner summary. |
| **Under-1-day onboarding** | Shops are driven by typed config + product catalog + WebP assets (`tenants/<slug>/` or DB seed), requiring zero component code edits. |
| **Mobile-first Kerala users on 4G** | Optimized for 375 px Android screens, WebP images ≤ 800 px, and fast CSS motion in Stage 1. |
| **No payment gateway / no owner menu editor in MVP** | WhatsApp confirmation + `upi://pay` deep link + QR; menus managed via config/seed for the first 3 shops. |
| **Strict Engineering Guardrails** | Money stored as integer **paise**; every query/storage key scoped by `shopSlug`/`shopId` with isolation tests; components kept ≤ ~200 lines; no invented real shop data; tests + `typecheck` + `lint` + `build` verified after every phase. |

---

## 3. Scope Phasing (Approach A)

### 3.1 Stage 1 — 1-Week "Pitch-First" Demo (Immediate Build Target)
**Goal:** Deliver a realistic, clickable, mobile-first demo on Vercel (`<demo-url>/s/eroor-demo`) in ~5–7 days so Anand can pitch the Eroor owner and validate whether custom cake enquiries or daily batch reservations are their primary pain.

**Included:**
- **Path-based multi-shop routing:** `/s/[slug]` (with middleware supporting `?shop=<slug>` and ready for subdomains later) + platform root `/` linking to the demo.
- **Demo data repository (`NEXT_PUBLIC_DATA_MODE=demo`):**
  - `ShopRepository` reads from `/tenants/<slug>/config.ts`, `products.ts`, and `copy.ts` (Zod-validated).
  - `OrderRepository` persists orders, enquiries, and shop settings in namespaced `localStorage` (`tray:<slug>`, `orders:<slug>`, `enquiries:<slug>`, `settings:<slug>`) and syncs live across tabs via `BroadcastChannel` + `storage` events.
- **Storefront (`/s/[slug]`):**
  - Header (nav links, wordmark/logo, live tray pill with item badge) + mobile menu sheet.
  - Hero tuned for destination pre-orders ("Reserve before you visit" + "Custom cake? Get a quote").
  - Occasion tiles (Birthday, Tea-time, Gift boxes, Office, Festive, Custom cake—hidden if shop has none).
  - Signature items showcase + Deals / Swiggy-Zomato strip + Contact / Footer (placeholder FSSAI, hours, address, `Made with {PLATFORM}`).
- **Menu & Tray (`/s/[slug]/menu`):**
  - Category tabs, occasion filter chips, quick filters (`Eggless`, `Veg`, `Same day`).
  - `ProductCard` adapting to all 4 `orderStyle`s (`box`, `options`, `simple`, `enquiry`) with Egg/Eggless & Veg/Non-veg badges, allergen tags, and lead-time tags.
  - `ProductSheet` (mobile bottom sheet / desktop side drawer) for `options` products with live price calculation, cake-message live preview, and optional design photo preview.
  - `BoxBuilder` for `box` products (size segmented picker, `SlotGrid` with numbered `circle` or `square` slots, eligible item picker, "Fill box with this" shortcut).
  - `TrayPanel` (desktop sticky sidebar) + `MobileTrayBar` (mobile sticky bottom pill + expandable review sheet) + `LeadTimeNote` + delivery minimum shortfall hint + subtle CSS add-to-tray feedback toast.
- **3-Step No-Account Checkout Modal/Sheet:**
  - Step 1 (*When & how?*): Pickup vs. Delivery (area zone chips + fee + address + landmark) + valid date chips (computed from longest tray lead time) + time slot pills.
  - Step 2 (*Who is it for?*): Name, 10-digit `+91` WhatsApp, optional Instagram, kitchen note.
  - Step 3 (*A last look*): Server-equivalent price recalculation in paise, delivery fee, total → saves order *before* opening WhatsApp.
  - Success view: Order code (`ED-XXXX`), receipt, **"Confirm on WhatsApp"** (`wa.me` prefilled summary), **"Pay via UPI"** (`upi://pay` link + QR on desktop), and link to `/s/[slug]/order/[code]`.
- **Custom Cake Enquiry (`/s/[slug]/custom`):**
  - Occasion, needed date (≥ `today + customLeadDays`), servings/weight slider, budget range, flavour, egg/eggless, design notes, up to 3 reference photos (client-resized data URLs in demo), pickup/delivery area, name, WhatsApp → saves enquiry + prefilled WhatsApp handoff.
- **Mobile-First Kitchen Board (`/s/[slug]/kitchen`):**
  - Tabs: **Board** (`New` → `Confirmed` → `Preparing` → `Ready` → `Handed over`, with `Today` / `Tomorrow` / `All` day filter, `+ Simulate order` / `+ Simulate enquiry` in demo mode, and `Taking orders` toggle) and **Enquiries** (`New` → `Quoted` → `Won` / `Lost`).
  - `QuoteForm`: Quote price (`quotePaise`), optional deposit (`depositPaise`), and quote note → generates WhatsApp quote message.
  - **1-Tap Convert to Order** from an enquiry.
  - **Live Proof KPI strip:** Confirmed Orders, Booked Revenue (`Confirmed ₹`), Collected Cash (`Paid ₹`), and Enquiry Conversion Rate.

**Explicitly Cut from Stage 1:**
- GSAP 3 / ScrollTrigger / Flip / MotionPath / Lenis smooth scroll / SVG bite-mark preloader / 3D kraft-box-fold page transition (use fast Tailwind/CSS transitions in Stage 1).
- Wildcard subdomain DNS & custom domain SSL configuration.
- Second demo tenant (`cookie-studio`), Supabase migrations, Auth OTP, RLS, Storage uploads.
- Daily item cap enforcement UI, printable Prep List, Delivery Run Sheet, Malayalam toggle, full 60-day PDF/exportable report view.

### 3.2 Stage 2 — Pilot Hardening (Triggered When Shop #1 Agrees)
- Swap `eroor-demo` placeholders with real shop branding, FSSAI, menu, UPI ID, WhatsApp, delivery zones, and WebP cut-out photos.
- Enable `NEXT_PUBLIC_DATA_MODE=live` with Supabase Postgres, RLS, Email OTP (`staff` table), Realtime (`orders`, `enquiries`), and Storage (`uploads/<shop_id>/`, 5 MB max, resized WebP).
- Server Actions / Route Handlers for authoritative server-side price recalculation, slot capacity, `dailyLimit`, `sold_out` date overrides, and `taking_orders`.
- **1-tap signed owner confirmation link** (`/s/[slug]/owner/confirm?code=...&token=...`) embedded in the owner WhatsApp notification so orders can be confirmed/marked paid without logging into the full board.
- Printable **Prep List** and **Delivery Run Sheet** ("Copy driver list").

### 3.3 Stage 3 — Proof & Polish (During 60-Day Trial)
- **60-Day Proof Report (`/s/[slug]/kitchen/report`):** Confirmed orders, booked ₹, collected ₹, estimated Swiggy/Zomato commission saved (18–25% range), enquiry-to-order conversion rate, and repeat customer count by phone number.
- Optional **GSAP Motion Pass** (preloader, signature carousel with shape-aware motion, pinned how-it-works, box-fold transition, fly-to-tray arc) strictly honoring `prefers-reduced-motion` and 60 fps mobile budgets.
- Wildcard subdomains (`<slug>.{platform}`) + custom domain lookup in `middleware.ts`.
- Local SEO (`Bakery` JSON-LD, dynamic OG image) + optional Malayalam UI toggle (`copy.ml`).

### 3.4 Out of Scope (Later / Post-Pilot)
- Public Kochi multi-shop directory, self-service menu/theme editor UI, Razorpay gateway webhooks, native apps.

---

## 4. Design System & Visual Tokens

Each shop config defines a `themePreset` (`candy` | `heritage` | `fresh`) and optional per-token overrides exposed as CSS variables:

| Preset | `--c-primary` | `--c-ink` | `--c-cream` | `--c-butter` | `--c-accent` | `--c-success` | Best For |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`candy`** (default) | `#F2C4DC` | `#4A2C22` | `#FBF6F1` | `#F3E3B5` | `#B4507F` | `#3E8E5E` | Modern dessert studios / macarons / cookies |
| **`heritage`** | `#E8D2A6` | `#3B1A1E` | `#FCF8F2` | `#F2E5D0` | `#8A2D3B` | `#2E7D52` | Legacy Kochi bakeries |
| **`fresh`** | `#DDE6D5` | `#24332C` | `#FAFBF9` | `#F1E6D6` | `#C2593F` | `#2F7A54` | Neighbourhood artisan cafés (used by `eroor-demo`) |

- **Typography (`next/font`):** Headings `Bricolage Grotesque` (800, tight tracking `-0.03em`), Body/UI `Outfit` (400/500/600), Display/Wordmark `Fraunces` or `Gluten` (configurable per shop).
- **Geometry:** Cards `20px` radius, modals `28px`, pills `9999px`, product tiles `16px`. Warm subtle shadows (`0 20px 40px -20px rgb(36 51 44 / 0.22)`).
- **Product `shape` & `bg`:** Each product declares `bg` (card tile tint) and `shape` (`round` | `square` | `tall` | `wide`) for neutral SVG/shape placeholders until real WebP cut-out photos are supplied (never stock/scraped photos).
- **Accessibility:** Minimum 4.5:1 contrast for body text across all 3 presets (verified by an automated contrast test), keyboard focus rings, Esc-closable modals/sheets, `aria-live="polite"` toasts.
- **UI Inspiration (`21st.dev` MCP):** While the primary visual direction, theme presets (`candy` / `heritage` / `fresh`), and section structure come from the brief, agents may query the `21st` MCP server (`search` / `get_component`) for layout/interaction inspiration (e.g., sheets, steppers, cards, kitchen boards) and adapt structure/behavior strictly onto the project's own fonts, colors, and CSS variables.

---

## 5. Product Model, Tray Logic & Enquiry Conversion Rules

### 5.1 Four Order Styles & Product Schema
```ts
type OrderStyle = 'box' | 'options' | 'simple' | 'enquiry';
type ProductShape = 'round' | 'square' | 'tall' | 'wide';

type OptionGroup =
  | { id: string; label: string; type: 'single'; required: boolean;
      choices: { id: string; label: string; priceDeltaPaise: number }[] }
  | { id: string; label: string; type: 'toggle'; priceDeltaPaise: number }
  | { id: string; label: string; type: 'text'; maxLength: number }
  | { id: string; label: string; type: 'photo'; required: boolean };
```
- Money in TypeScript and DB is **always integer paise** (`₹650` = `65000`). Formatted with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.

### 5.2 Lead-Time Engine (`lib/lead-time.ts`)
- Computes earliest valid fulfilment date from `now` in `Asia/Kolkata` (`IST`, UTC+5:30):
  1. Find `maxLeadHours = max(item.leadHours)` across all tray lines (`0` if empty).
  2. If `maxLeadHours === 0` and current IST time is `>= shop.sameDayCutoff` (`"11:00"`), earliest candidate starts at **tomorrow** (`+1 day`).
  3. Otherwise start at `ceil((nowIst + maxLeadHours))` mapped to calendar date in IST.
  4. Walk forward day-by-day up to `bookingWindowDays` until finding a date not in `closedDays`, compatible with every tray item's `availableDays` and `seasonal` window, and not in `sold_out`.
  5. Return `{ earliestDate, reasonItemName, reasonHours, availableDates[] }` so `LeadTimeNote` and Checkout Step 1 explain disabled days accurately.

### 5.3 Enquiry-to-Order & Proof Accounting Rules *(Resolved Builder Spec)*
- **Quote pricing (`QuoteForm`):** `quotePaise` represents the **quoted item/cake subtotal** (`subtotal_paise`). If the enquiry's `method === 'delivery'` and `zone` matches a configured `deliveryZones` entry, `delivery_paise` is added automatically to produce `total_paise = subtotal_paise + delivery_paise` (or `0` for `pickup`).
- **1-Tap Convert to Order:** `slot_id`, `address`, and `landmark` are **nullable/optional on `orders`** when `source === 'enquiry'` (the kitchen modal defaults `slot_id` to `null` / `"To be confirmed"` and allows optionally picking a slot or entering an address before tapping "Create Order", never blocking 1-tap conversion).
- **UPI Pay Amount on `/order/[code]`:**
  - If `payment_status === 'unpaid'` and `deposit_paise > 0`, UPI deep link sets `am=` to `deposit_paise / 100`.
  - If `payment_status === 'deposit_paid'`, UPI deep link sets `am=` to `(total_paise - paid_paise) / 100`.
  - Otherwise `am=` is `total_paise / 100`.
- **`Confirmed ₹` & Proof Accounting:**
  - Orders start at `status = 'new'` (`payment_status = 'unpaid'`).
  - Converting an enquiry creates an order directly at `status = 'confirmed'`.
  - **Booked Revenue (`Confirmed ₹`)** = sum of `total_paise` for orders with `status IN ('confirmed', 'preparing', 'ready', 'handed')`. Unconfirmed `new` orders and `cancelled` orders are excluded so abandoned WhatsApp links never inflate ROI.
  - **Collected Revenue (`Paid ₹`)** = sum of `paid_paise` across non-cancelled orders.

---

## 6. Data Model (Shared Across Demo & Stage 2 Supabase)

- `shops (id, slug, custom_domain, config jsonb, plan, active, created_at)`
- `products (shop_id, id, name, tagline, description, category, occasions[], order_style, price_paise, unit, options jsonb, box_group, tags[], eggless, veg, lead_hours, daily_limit, available_days[], seasonal jsonb, shape, bg, image, featured, active, sort)`
- `sold_out (shop_id, product_id, day)`
- `orders (id, shop_id, code, status ['new','confirmed','preparing','ready','handed','cancelled'], payment_status ['unpaid','deposit_paid','paid'], paid_paise, deposit_paise, customer_name, whatsapp, instagram, note, method ['pickup','delivery'], zone, address, landmark, fulfil_date, slot_id, lines jsonb, subtotal_paise, delivery_paise, total_paise, source ['site','enquiry'], confirm_token_hash, created_at, confirmed_at, status_changed_at)`
- `enquiries (id, shop_id, status ['new','quoted','won','lost'], occasion, needed_date, servings, weight_kg, budget, flavour, eggless, notes, photo_urls[], method, zone, customer_name, whatsapp, company, quantity, quote_paise, deposit_paise, quote_note, order_id, created_at, quoted_at)`
- `shop_settings (shop_id, taking_orders, chime)`
- `staff (shop_id, email, name, role)`

---

## 7. Under-1-Day Shop Onboarding Checklist

1. **Intake (30 min):** Shop name, slug, order prefix, FSSAI no., address, maps link, WhatsApp, UPI ID, Swiggy/Zomato links, pickup/delivery zones & fees, slots, cutoff time, closed days.
2. **Menu & Assets (2–3 hrs):** Populate catalog rows (category, occasion, eggless/veg, order style, option deltas, box sizes, lead hours); resize product cut-outs to WebP ≤ 800 px.
3. **Config & Seed (1 hr):** Add `/tenants/<slug>/` config + products (or run Supabase seed); select theme preset; run Zod schema + contrast tests.
4. **Smoke Test (30 min):** Place 1 test mixed tray order (`box` + `options` + `simple`) and 1 custom enquiry on a mobile phone; verify lead-time date, WhatsApp link text, UPI deep link, and kitchen sync.
5. **Owner Handoff (15 min):** Bookmark `/s/<slug>/kitchen` on owner's phone and walk through confirming orders + quoting enquiries.

---

## 8. Antigravity Workspace Adaptation

- Project instructions live in **`AGENTS.md`** (and `.agents/rules/` if needed) instead of `CLAUDE.md` (we'll leave your existing [Bakery Website Claude Code Prompt.md](file:///Users/lakshmi/Documents/GitHub/Bakery%20Website/Bakery%20Website%20Claude%20Code%20Prompt.md) untouched as reference).
- Project root: `/Users/lakshmi/Documents/GitHub/Bakery Website`
- Design doc & implementation plan live in `docs/superpowers/specs/` and `docs/superpowers/plans/` once the repo is initialized.
