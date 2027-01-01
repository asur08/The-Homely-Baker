# Changelog

All notable milestones for The Homely Baker are documented here.

## [Delivery by distance] — 2027-01-01

- Bakers mark their kitchen on a map and set distance bands ("up to 3 km ₹40", up to 4 bands; the last one is the furthest they deliver), with optional free delivery above an amount (`lib/delivery.ts`, `components/delivery/DeliveryAreaEditor.tsx`, sign-up and Settings).
- Checkout asks for a map pin (Leaflet, `components/map/SpotPicker.tsx`; "Use my location" or drag) and a pincode. The server works out the fee from the pin (straight line × 1.4 for road bends) and refuses delivery beyond the last band, offering pickup or a message to the baker. Custom cake enquiries use the same check.
- "I'll confirm the fee" switch: delivery orders wait for the baker to set the fee on the order card. Migration 0024 adds `set_order_delivery_fee` (new or waiting orders, before any payment; total and advance worked out again) and stops `set_order_status` from confirming an order whose fee is waiting.
- Older shops with named delivery areas and no spot on the map: every delivery fee is confirmed by the baker until they set their spot (Settings shows a nudge).
- The kitchen card shows the distance, an "Open the customer's pin in Maps" link and a warning when the pin is far from the typed pincode (`lib/server/pincodes.ts`, India Post open data, built by `scripts/pincode-centroids.py`).
- The browser may now ask for location on our own pages (`Permissions-Policy: geolocation=(self)`).

## [Name and address: The Homely Baker] — 2026-12-17

- The platform's final name is **The Homely Baker**, at https://www.thehomelybaker.com. Bakers' personal links are `<shop>.thehomelybaker.com`.
- `lib/brand.ts` gains `siteUrl()` (reads `NEXT_PUBLIC_SITE_URL`, defaults to the new address). The sitemap, `robots.txt` (now points to the sitemap) and link previews use it, so shared links show the right address.
- The home page now has a proper link preview (title, description, site name) for WhatsApp, Instagram and Facebook, and a canonical address.
- README, AGENTS.md, `.env.example`, code comments and test examples now use the real name and domain instead of the old "Bakeshelf" working name and `{PLATFORM}` placeholders.

## [Landing polish and redrawn bakes] — 2026-12-14

- Redrew the hero cake (`HeroCake`), chai glass, cookie, cupcake mascot and the order-page cake (`MiniCake`) in a polished cartoon style: three-quarter view, curved sponge layers, glossy drip frosting, piped rosettes, shiny cherries, cel shading and soft ground shadows. The hero bakes still have no faces.
- Removed the small labels that only repeated their section title; kept "sound familiar?" and "pricing".
- Fewer outlines: step cards, the design tray, the FAQ and the board pills now sit on a soft shadow. Buttons, chat bubbles, phones, price boxes and the order note keep the chunky outline.
- Bigger hero and closing "Start free" buttons, more room between sections, and looser line height for reading.
- The hero glow is now a peach-to-blush gradient with a fine grain instead of a flat circle; cards in a row rise in one after another. Reduced motion still turns every movement off.

## [Warm landing page] — 2026-12-14

- The landing page now has a warm, rounded, friendly look instead of the formal editorial one (`DESIGN.md`, "Landing page"): frosting-coloured bands with wavy edges, a cake-slice "o" in the wordmark and headline, drawn bakes in the hero (no faces), smiling cupcakes, a tray of macarons for the 12 designs and pricing as cake boxes with bows.
- New headline "Fresh from home ovens, into one link" and friendlier section titles; the wording of paragraphs, answers, buttons and links is unchanged.
- No longer says "for Kerala home bakers", including the page title.
- Motion: page and section slide-ins, scroll-driven rises and wave edges, falling sprinkles and springy hover on buttons and cards. No extra animation when a button is pressed (also removed the pop when picking a design). Reduced motion turns all of it off.
- Fonts for the landing page (Fraunces with soft axes, Nunito, Caveat) load only when used.
- The sign-up, login, designs, explore and legal pages are unchanged. Removed the old hero chat, phone frame and photo fade parts that only the old landing page used.

## 2026-12-11 · Full browser check fixes

- Shop home pages no longer scroll sideways on desktop: the pinned "How it works" section keeps its side margins on a wrapper, so GSAP pins it at the right width.
- On phones, once a box is full the bottom bar shows "Add box · ₹price" instead of a greyed-out Check out with no explanation. While filling, it says how many are left.

## [Outage protection] — 2026-12-11

- `/api/health` for uptime monitors: 200 when the site and database are fine, 503 when not, no private details (`lib/server/health.ts`).
- Checkout plan B: if the order system can't be reached (no connection or a 5xx answer), the customer gets "Send order on WhatsApp" with the whole order; fixable problems still show the usual message (`lib/api-error.ts`, `components/checkout/WhatsAppBackup.tsx`).
- Automatic copy of every saved order to the baker's WhatsApp, sent after the reply so it never slows or breaks checkout. Off by default; WhatsApp Cloud API template or any https webhook via `ORDER_COPY_PROVIDER` (`lib/server/order-copy.ts`).
- Kitchen → Settings → "Download my data": orders, customers and menu as spreadsheet-safe CSV, or everything as one JSON backup without order link keys (`lib/data-export.ts`).
- Owner checklist for backups, alerts, status page and the order copy: `docs/reliability.md`.

## [Landing page revamp] — 2026-12-11

- New landing page for Kerala home bakers (`app/(platform)/page.tsx`, `components/landing/`): one promise, one main action (Start free), a hero where a WhatsApp question becomes an order on the kitchen board, how it works, real screens of the order page and kitchen, the 10 designs as jars on a shelf, pricing, questions and a final call.
- `DESIGN.md`: the "Kerala bakery shelf" look for platform pages, with its colours as Tailwind tokens (`sign`, `chip`, `glass`, `cardamom`, `halwa`, `steel`).
- The name and web address live in `lib/brand.ts` (placeholders `{PLATFORM}` and `{DOMAIN}` until final); every page reads them.
- Unconfirmed prices and the Free order limit show as marked placeholders.
- Real app screenshots in `public/landing/`, regenerated with `scripts/landing-shots.cjs`.
  (Dec 24: the unused screenshots were removed to keep the site small; run the script again if they are needed.)
- Fix: the cake message preview on the item sheet was hidden behind the cake photo.

## [Premium motion and tap effects] — 2026-12-11

- Motion feel per design (`lib/motion.ts`, CSS variables from `themeStyle`): calm for formal designs, a little bounce for semi-formal, playful bounce for playful designs.
- Every button and button-like link presses in slightly when tapped (CSS only, `app/globals.css`).
- "Added" bounce on the tray count, the phone tray bar, the card's quantity and the "Add to box" plus (`lib/anim/use-bump.ts`); skipped while a flying item is on its way, since it bounces on landing.
- Product photos fade and settle in as they load, marked by a tiny head script that works before React starts (`lib/anim/photo-fade.ts`).
- Item sheet, tray sheet and checkout slide up on phones and settle in on wider screens; checkout and sign-up steps slide the way you are going; toasts rise in.
- Shop pages fade in when you move between them (`app/s/[slug]/(site)/template.tsx`); the first page shows at once.
- Landing page cards and the design gallery fade in as they scroll into view, using CSS scroll timelines (no script; older browsers just show them).
- Design picker cards bounce in their own design's motion feel when picked.
- Everything respects "reduce motion"; only transform and opacity move, so nothing shifts the layout.

## [Stage D: customers, money and insights] — 2026-12-10

- Kitchen **Customers** tab (`lib/customers.ts`) with "Coming up in the next 14 days" birthday and anniversary reminders (`lib/occasions.ts`).
- Optional "Remind me next year" question at checkout, saved on the order with the customer's consent.
- Kitchen **Money** tab (`lib/money-report.ts`): monthly totals built on `computeProofMetrics`, deposits owed, expenses, profit and CSV download (formula-safe cells).
- Kitchen **Insights** tab (`lib/insights/`): best and slow sellers, seasons, weekdays, margins from item costs, repeat customers, cancellations and slot fill.
- Public "Bestseller" tag on menu cards in all ten designs (`lib/bestsellers.ts`, `get_bestsellers()` in `0010`).
- Migration `0010`: staff-only `expenses` and `product_costs`.
- Fix: with "reduce motion" switched on, the shop's loading screen no longer stays on screen for ever.

## [Stage C: photos and safety] — 2026-12-10

- GitHub Actions gate on every push and PR: tests, type check, lint (zero warnings) and build.
- zod 4, `server-only`, PostCSS fix inside Next.js; removed unused `react-hook-form` packages; browser safety headers; page transition uses theme colours.
- 64 KB request cap, at most 50 of one item and 30 lines per order, length limits on every customer text field.
- Rate limits in Postgres (`0007`), money and status checks (`0008`), `photos` storage bucket (`0009`).
- Real photo uploads for reference photos and menu items; kitchen cards show reference photos; orders accept only own-storage photo links.
- Terms and Privacy pages, linked from checkout, sign-up and the landing page.

## [Stage 1 Demo] — 2026-12-04

### Task 1: Workspace, Schemas, Themes & Demo Tenant (`1b54c15`)
- Scaffolded Next.js 15 (App Router), TypeScript strict mode, Tailwind CSS v4, ESLint, and Vitest.
- Defined domain types (`lib/types.ts`), Zod schemas (`lib/schemas.ts`), integer-paise INR formatting (`lib/format.ts`), and accessible WCAG `>= 4.5:1` theme presets (`candy`, `heritage`, `fresh` in `lib/themes.ts`).
- Created the `eroor-demo` placeholder tenant (`tenants/eroor-demo/config.ts`, `products.ts`, `copy.ts`).

### Task 2: Canonical Paise Pricing, Order Codes, UPI & WhatsApp Builders (`0ca23db`)
- Added integer-paise pricing and 50% custom-cake deposit calculations (`lib/pricing.ts`).
- Added deterministic-format order code generation (`lib/order-code.ts`), UPI intent deep-link builder (`lib/upi.ts`), and WhatsApp order/enquiry/quote link builders (`lib/whatsapp.ts`).

### Task 3: IST Lead-Time & Slot Capacity Engine (`1b6e3c6`)
- Implemented `Asia/Kolkata` (`IST`, UTC+5:30) fulfilment date resolution enforcing `sameDayCutoff`, `closedDays`, `leadHours`, `customLeadDays`, and `bookingWindowDays` (`lib/lead-time.ts`).
- Added active-order slot capacity aggregation (`lib/slots.ts`).

### Task 4: Repository Contracts, Demo Storage & Proof Metrics (`d4169e3`, `7533d94`)
- Defined `ShopRepository` and `OrderRepository` interfaces (`lib/repo/types.ts`) with `NEXT_PUBLIC_DATA_MODE` switching (`lib/repo/index.ts`).
- Implemented Zod-backed `DemoShopRepository` (`lib/repo/demo-shop.ts`) and slug-isolated `DemoOrderRepository` backed by `localStorage` + `BroadcastChannel` (`lib/repo/demo.ts`, `lib/repo/demo-storage.ts`), preventing same-tab double notifications.
- Added proof KPI calculations for orders, revenue, and commission saved (`lib/proof.ts`).

### Task 5: Multi-Shop Routing, Theme Injection & Storefront (`b347eb5`, `124b6f9`)
- Added `/?shop=<slug>` redirect middleware (`middleware.ts`), `{PLATFORM}` landing page (`app/(platform)/page.tsx`), and `/s/[slug]` layouts injecting per-shop CSS variables and display fonts (`app/s/[slug]/layout.tsx`).
- Built storefront components (`Header`, `Hero`, `OccasionTiles`, `SignatureGrid`, `DealsAndApps`, `Footer`, `PausedBanner`, `ShapePlaceholder`, `ToastStack`).

### Task 6: Shared Tray Store, Menu Filters & 4 Order Styles (`a1f7510`, `336b915`)
- Added slug-scoped Zustand tray store (`lib/tray-store.ts`, `lib/tray-storage.ts`) and `/s/[slug]/menu`.
- Implemented search and category/occasion/dietary filters (`MenuFilters`, `MenuProductGrid`, `ProductCard`), `ProductSheet` (`OptionGroupField`), `BoxBuilder` for mix-and-match boxes, `LeadTimeNote`, `TrayPanel`, and `MobileTrayBar`.

### Task 7: 3-Step No-Account Checkout & `/order/[code]` UPI Page (`3b6e48c`, `e6d5e8a`)
- Implemented `CheckoutModal` (`StepWho`, `StepHow`, `DeliveryFields`, `StepReview`, `OrderLinesReceipt`, `SuccessView`) with zone minimum guards, IST slot validation, WhatsApp handoff, and repository persistence.
- Added `/s/[slug]/order/[code]` (`OrderStatusClient`, `OrderUpiPanel`) with QR code rendering, UPI deep link, and live status sync.

### Task 8: Custom Cake Enquiry & Mobile-First Kitchen Board (`80a3eb7`, `efb2a75`)
- Built `/s/[slug]/custom` (`EnquiryForm`, `EnquiryFulfilmentSection`, `PhotoUpload` with client-side canvas resizing in `lib/image-resize.ts`, `EnquirySuccessCard`).
- Built `/s/[slug]/kitchen` (`KitchenShell`, `KitchenHeader`, `KitchenBoardView`, `ProofKpiStrip`, `OrderCard`, `OrderCardActions`, `EnquiryCard`, `QuoteForm`, `EnquiryConvertPanel`, and demo reset/seed helpers in `kitchen-demo.ts`) with error toast guards on mutations.

### Task 9: Final Demo Verification & Documentation
- Added `README.md` (local setup, demo URLs, `NEXT_PUBLIC_DATA_MODE` toggle, under-1-day onboarding guide, and go-live placeholder checklist), `CHANGELOG.md`, and ignored `tsconfig.tsbuildinfo` in `.gitignore`.
