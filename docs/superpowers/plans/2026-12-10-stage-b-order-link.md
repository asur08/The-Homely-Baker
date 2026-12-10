# Stage B — The Customer's Order Link Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** A customer opens a baker's own link on a cheap phone, sees a light and fast order page in Malayalam or English, can't pick a full slot or a sold-out item, agrees to the cancellation note and orders. The baker's phone chimes. The customer's order page updates itself. The baker has a Share kit to spread the link.

**Spec:** `docs/superpowers/specs/2026-12-10-launch-roadmap.md` (Stage B), `docs/superpowers/specs/2026-12-10-chat-first-home-bakers-design.md` (§3 Phase 1 items 3–4, 9).

**Builds on:** Stage A (`docs/superpowers/plans/2026-12-10-stage-a-baker-accounts.md`).

## Global Constraints

Same as Stage A (money in paise, `shop_id` isolation and RLS, IST dates, service key only in `lib/server/*`, demo mode unchanged, placeholders only, files ≤ ~200 lines, gate `npm test && npm run typecheck && npm run lint` plus `npm run build` for `app/` or `components/`). Commit lines end with the executor's `Co-Authored-By:` / `Claude-Session:` trailers.

- **Light page rule:** shops whose `plan` is `free` or `baker` get the light shell: no preloader, smooth scroll, page transitions or GSAP flights. `pro` keeps the current storefront. Demo tenants stay `pro`.
- **Language rule:** only interface words are translated. Shop names, item names, prices and the baker's own text are never translated.

## Review Focus

1. **A customer on `amma.<root>` taps a menu link.** They stay on the baker's address; the kitchen is never redirected to the personal link. Tested in Task 8 (`resolveHostRoute`).
2. **A shop with a cancellation policy gets an order without the "I agree" tick** (old client or a crafted request). The server answers 422 `policy_not_accepted`. Tested in Task 3.
3. **Two customers race for the last place in a slot.** Checkout greys it out from `get_slot_availability`, and `place_order` still refuses the second. Tested in Task 4.
4. **An item is hidden after it was ordered.** Receipts, kitchen cards and WhatsApp messages still show its name. Tested in Task 1.
5. **Malayalam is chosen, then the page reloads.** The choice sticks (cookie `lang`), and prices still read `₹650`. Tested in Task 9.

---

### Task 1: Smaller fixes (names on order lines, Google review window, search basics)

**Files:** `lib/types.ts`, `lib/schemas.ts`, `lib/pricing.ts` (canonical lines carry names), `lib/tray-format.ts`, `lib/whatsapp.ts`, `components/order/OrderFeedbackCard.tsx`, `app/robots.ts`, `app/sitemap.ts`, `app/s/[slug]/kitchen/page.tsx` and `app/s/[slug]/(site)/order/[code]/page.tsx` (`robots: noindex` metadata). Test: `tests/stage-b-fixes.test.tsx`.

- Order lines gain optional `name` (simple, options, box; and box `items[].name`). `recalculateOrderTotals` fills them from the products. Display code prefers `line.name`, then the current product, then the id.
- `OrderFeedbackCard`: open the Google window first (synchronously in the click), then save the click.
- `robots.ts` disallows `/s/*/kitchen`, `/s/*/order/`, `/api/`, `/login`, `/signup`; `sitemap.ts` lists the landing page and, in demo mode, the demo shops. Kitchen and order pages export `robots: { index: false }`.

Tests: names survive a hidden product in `describeTrayLine` and the WhatsApp text; `recalculateOrderTotals` adds names; the review click calls `window.open` before `markFeedbackGoogleClicked`; robots rules list the private paths.

Commit: `fix: keep item names on orders, open Google reviews first, add robots and sitemap`

### Task 2: Plan field and the light order page

**Files:** `lib/schemas.ts`, `lib/types.ts` (`plan?: 'free' | 'baker' | 'pro'`), `lib/repo/supabase-mappers.ts` + `supabase-shop.ts` + `lib/server/supabase-admin.ts` (read `shops.plan` into the config), `lib/shop-plan.ts` (`isLightPlan(shop)`; missing plan = `pro`), `app/s/[slug]/(site)/layout.tsx`, `components/site/LiteShell.tsx`, `app/s/[slug]/(site)/page.tsx`, `components/site/LiteHome.tsx`, `components/menu/MenuClient.tsx` (`lite` prop turns off GSAP motion). Test: `tests/lite-page.test.tsx`.

- Light layout: header, paused banner, footer, nothing else around the page.
- Light home: shop name, tagline and hero text, then the menu itself (`MenuClient lite`), so customers order from the first screen.
- `shopFromRow(row)` copies `row.plan` into `config.plan` when the row has it.

Tests: `isLightPlan`; a `free` shop's layout renders without the preloader and the home page renders the menu; a `pro` shop keeps the current sections; `shopFromRow` copies `plan`.

Commit: `feat: light order page for free and baker plans`

### Task 3: Cancellation policy at checkout and on the order page

**Files:** `lib/schemas.ts` (`CheckoutInputSchema.policyAccepted?: boolean`), `lib/order-validation.ts` (`policy_not_accepted`), `lib/build-order.ts` (store `policyAccepted` text snapshot), `components/checkout/StepReview.tsx`, `components/checkout/CheckoutModal.tsx`, `components/order/OrderStatusClient.tsx` (or a small `OrderPolicyNote`). Tests: `tests/order-validation.test.ts`, `tests/checkout-flow.test.tsx`.

- When `config.policies?.cancellation` is set, the review step shows it with an "I agree to this cancellation policy" tick, and "Place order" stays disabled until ticked.
- Server: missing or false `policyAccepted` → 422 `policy_not_accepted`, "Please agree to the cancellation policy."
- The order keeps `policyText` (the wording agreed to) and the order page shows it.

Commit: `feat: cancellation policy agreement at checkout`

### Task 4: Live slot and sold-out availability

**Files:** `supabase/migrations/0006_slot_availability.sql`, `lib/repo/types.ts` (`OrderRepository.getAvailability(slug, date)`), `lib/repo/demo.ts`, `lib/repo/supabase-extras.ts`, `lib/slots.ts` (`slotsFromCounts`), `components/checkout/CheckoutModal.tsx`. Tests: `tests/db-availability.test.ts`, `tests/repo-and-proof.test.ts`, `tests/checkout-flow.test.tsx`.

```ts
export interface DayAvailability { bookedBySlot: Record<string, number>; soldOutProductIds: string[] }
getAvailability(slug: string, date: string): Promise<DayAvailability>;
```

- `get_slot_availability(p_slug text, p_date date) returns jsonb` — `security definer`, `search_path = ''`, executable by anon and authenticated; only active shops; counts non-cancelled orders per `slot_id`; adds that day's `sold_out.product_ids`. It reveals counts only, never order details.
- Checkout uses `getAvailability` instead of `listOrders` (customers can't read orders in live mode), and greys out full slots.

Commit: `feat: public slot availability for checkout`

### Task 5: Order page refreshes itself

**Files:** `components/order/OrderStatusClient.tsx`, `lib/repo/supabase.ts` (Realtime channel only for a signed-in user). Test: `tests/track-pay-link.test.tsx` (or a new `tests/order-refresh.test.tsx`).

- While the page is open and visible, re-read the order every 30 s (`ORDER_REFRESH_MS = 30_000`), and once when the tab becomes visible again. Stop when the order is `handed` or `cancelled`.

Commit: `feat: customer order page refreshes itself`

### Task 6: Order alerts on the baker's phone

**Files:** `lib/order-alerts.ts` (`newOrderIds(prev, next)`), `components/kitchen/useOrderAlerts.ts` (chime through Web Audio, browser notification), `components/kitchen/AlertsToggle.tsx`, `components/kitchen/KitchenShell.tsx`, `app/manifest.ts` or `app/s/[slug]/kitchen/manifest.webmanifest/route.ts`, `public/icons/kitchen-192.png` + `-512.png` (plain generated shapes). Test: `tests/order-alerts.test.tsx`.

- After the first load, any order id not seen before triggers the chime (when the shop's `chime` setting is on) and, when permission was granted, a notification "New order AB-1234 · ₹650".
- An "Turn on order alerts" button asks for notification permission (browsers need a tap).
- The kitchen page links a web app manifest (`start_url` = that kitchen, `display: standalone`), so bakers can "Add to Home screen".

Commit: `feat: order chime, notifications and installable kitchen`

### Task 7: Share kit tab

**Files:** `lib/share-kit.ts` (`shopLink`, `instagramBioText`, `quickReplies`), `components/kitchen/ShareKitView.tsx`, `components/kitchen/QrCard.tsx` (uses `qrcode`), `components/kitchen/KitchenShell.tsx`. Test: `tests/share-kit.test.tsx`.

- The shop link (personal link when Task 8 is configured, else `/s/<slug>`), copy buttons.
- Instagram bio line: `Order cakes 👉 <link>`.
- WhatsApp quick replies: "Here's my menu & order link 👉 <link>", "Your deposit link: <link>/order/<code>" template (with `CODE` placeholder), "Thank you! Please leave us a review" when a review link exists.
- Printable QR card (shop name, link, QR) with a "Print" button (`window.print`, print-only styles).

Commit: `feat: share kit with quick replies and printable QR card`

### Task 8: Personal links

**Files:** `lib/host-routing.ts` (`resolveHostRoute`), `middleware.ts`, `lib/auth/middleware-session.ts` + `lib/auth/server.ts` + `lib/supabase-client.ts` (cookie domain = `.<root>` when set), `lib/share-kit.ts`, `.env.example` (`NEXT_PUBLIC_ROOT_DOMAIN`), README. Test: `tests/host-routing.test.ts`.

```ts
export type HostRoute =
  | { kind: 'pass' }
  | { kind: 'rewrite'; pathname: string }   // amma.<root>/menu → /s/amma/menu
  | { kind: 'redirect'; url: string };      // <root>/s/amma/menu → https://amma.<root>/menu
export function resolveHostRoute(a: { host: string; pathname: string; search: string; rootDomain: string | null }): HostRoute;
```

- Host matching ignores case and port. `www.<root>` and the bare root are the platform. Other single-label subdomains are shop slugs.
- On a shop subdomain, paths already under `/s/<that slug>` pass; `/api`, `/_next`, `/login`, `/logout`, `/signup` pass; everything else is rewritten under `/s/<slug>`.
- On the root, `/s/<slug>` customer pages redirect to the subdomain, except `/kitchen` (logins live on the root).
- Custom domains (`shops.custom_domain`) are left for later; `getShopByDomain` stays ready.
- No root domain configured (local, previews) → `pass`, everything works as today.

Commit: `feat: personal shop links on subdomains`

### Task 9: Malayalam and English switch

**Files:** `lib/i18n/dictionary.ts` (`en`, `ml`; keys typed from `en`), `lib/i18n/lang.ts` (`parseLang`, cookie `lang`), `components/i18n/LanguageProvider.tsx` (`useT()`), `components/i18n/LanguageToggle.tsx`, `app/s/[slug]/(site)/layout.tsx` (reads the cookie), and the customer-facing components: `Header`, `MenuFilters`, `ProductCard`, `TrayPanel`, `MobileTrayBar`, `LeadTimeNote`, checkout steps, `OrderStatusClient`, `PausedBanner`, `LiteHome`. Test: `tests/i18n.test.tsx`.

- Every `ml` key exists for every `en` key (type-checked and tested).
- The toggle sets the cookie for a year and updates the page without a reload.
- Malayalam wording is a first draft; the README asks for a native speaker check before the pilot.

Commit: `feat: Malayalam and English switch on customer pages`

### Task 10: Setup notes and Stage B smoke test

**Files:** `README.md` ("Personal links" DNS steps: wildcard `*.<root>` CNAME to Vercel, `NEXT_PUBLIC_ROOT_DOMAIN`; `npx supabase db push` for 0006), `tests/stage-b-smoke.test.tsx`.

- Smoke: a light shop's home renders the menu; the language toggle switches a visible word; `resolveHostRoute` rewrites a subdomain.

Commit: `docs: personal link setup and Stage B smoke test`
