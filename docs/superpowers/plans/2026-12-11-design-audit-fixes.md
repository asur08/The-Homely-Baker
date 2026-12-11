# Implementation brief: fix the design-audit findings

**For:** Claude (Claude Projects, Claude Code or any coding agent) · **Repo:** `asur08/kochi-bakery-platform`
**Source:** `docs/audit/2026-12-11-design-audit.md` (full evidence and screenshots in `docs/audit/design-2026-12-11/`)
**Work on branch:** `claude/ecstatic-ptolemy-2nptnx` (or a new branch off it). Do **not** open a pull request unless asked.

This file is meant to be read on its own. Read "Project rules" first, then do the batches in order.

---

## 0. What the app is (30 seconds)

`{PLATFORM}` is a multi-tenant pre-order website for Kochi bakeries and home bakers. Next.js 15 (App Router),
TypeScript strict, Tailwind CSS v4. Customers open a shop link (usually from WhatsApp or Instagram) on a phone,
build a basket, pick a date and slot, and send the order. The baker runs a "kitchen board" page. Demo mode
(`NEXT_PUBLIC_DATA_MODE=demo`, the default) keeps everything in the browser. The audience is home bakers and
customers in Kerala, mostly on budget Android phones, many reading Malayalam.

Demo shops: `eroor-demo` (design `fresh`) and `candy-demo` (design `candy`), in `tenants/`.
Routes: platform pages in `app/(platform)/`, shop pages in `app/s/[slug]/`.

## 1. Project rules (these override anything below if they conflict)

1. **Brand placeholder.** Never type the platform name. Use `BRAND_NAME` / `brandDomain()` from `lib/brand.ts`.
   Keep the literal `{PLATFORM}` where it already appears.
2. **Never invent real shop data.** No real shop names, menus, prices, addresses, WhatsApp numbers, UPI IDs or
   FSSAI numbers. Demo data stays clearly marked `eroor-demo` (prefix `ED`) / `candy-demo` (prefix `CD`).
3. **Money is integer paise** with a `*Paise` suffix (`₹650` = `65000`). Format only with `formatInr(paise)`.
4. **Multi-tenant.** Never hard-code shop copy, theme colours, phone numbers or prices in components. Scope every
   repository call, `BroadcastChannel` and `localStorage` key by `shopSlug` (`tray:<slug>`, `orders:<slug>`, …).
5. **Time is `Asia/Kolkata` (IST, UTC+5:30)** for all dates, cutoffs and lead times.
6. **Platform pages follow `DESIGN.md`** (Wada No. 263: Slate `sign`, paper, Burnt Sienna `sienna`, Pinkish
   Cinnamon `cinnamon`, mint, `steel` for secondary text; Baloo Chettan 2 + Noto Sans Malayalam; flat, no
   shadows). Shops follow `lib/themes.ts` (10 designs: heritage, ganache, atelier, spice, fresh, coastal, kaapi,
   candy, pistachio, sunday). Ink on cream/butter must stay **≥ 4.5:1** in every design.
7. **Product pictures** are the existing neutral shape placeholders or the existing demo photos. Never add stock
   or scraped photos.
8. **Do not touch** `Bakery Website Claude Code Prompt.md`.
9. **Code hygiene.** Keep files ≲ 200 lines. Strict TDD where the change is testable (write the failing test,
   make it pass, verify, commit). Motion uses only `transform` and `opacity`.
10. **Accessibility floor.** Tap targets 44 × 44 px (never under 24 × 24). Body text ≥ 14 px (kitchen) and ≥ 16 px
    on customer pages. Respect `prefers-reduced-motion`.

**Verify after every batch:**

```bash
npm test && npm run typecheck && npm run lint
npm run build        # for any UI or route change
```

Baseline before this work: **68 test files, 466 tests, all passing; lint and types clean.** Do not leave it worse.

## 2. Decisions already made (so you can proceed without asking)

| Question | Decision |
| --- | --- |
| Shop loading screen (F1) | Turn it **off** in both demo tenants and make the component never show on order-status pages. Keep the code (a shop may opt in), but cap it at 400 ms when on. |
| "Start free" in demo (F5) | Run the real sign-up steps with **sample data and no saving** in demo mode, ending on a link to the demo kitchen. |
| Kitchen link in customer footer (F14) | **Hide in live mode**, keep in demo mode (`isLiveMode()` from `lib/repo`). |
| Delivery-app links (F9) | **Move later in the page** by reordering `sections` in the tenant configs. Do not delete them. |
| Template extras on shop home (F8) | **Optional, last.** Do only the small, safe subset listed under F8. |
| `AGENTS.md` vs code (F18) | **Do not change code.** Update `AGENTS.md` to match reality (see F18). |

---

## Batch 1: Stop hurting real customers (P1)

### F1: Remove the forced 2–3 second loading screen

- **Evidence:** `components/site/Preloader.tsx` lines ~37–38: `minDuration = 1750`, `maxDuration = 3400`, then ~0.9 s of
  curtain animation. Both demo tenants set `preloader: { enabled: true, bites: true }`
  (`tenants/eroor-demo/config.ts:15`, `tenants/candy-demo/config.ts:21`). A real order link
  (`/s/candy-demo/order/CD-1004?k=sample-0`) still showed only the bite-mark logo 1.5 s after load.
- **Do:**
  1. Set `preloader.enabled` to `false` in both tenant configs (leave the `'preloader'` entry in `sections` harmless).
  2. In `Preloader.tsx`, lower `minDuration` to `400` and `maxDuration` to `800`, and skip entirely when the
     path contains `/order/` (use `usePathname()`), or when `document.readyState === 'complete'` already.
  3. Make sure nothing is hidden behind the curtain for assistive tech: `aria-hidden` while visible, and no focus trap.
- **Done when:** opening `/s/candy-demo`, `/s/eroor-demo/menu` and an order link on a fresh browser profile shows
  page content immediately (no full-screen logo). Add a test that the component renders nothing when
  `enabled: false`, and nothing on an `/order/` path.

### F2: Cake options panel and checkout window must scroll with a mouse wheel (Lenis)

- **Evidence (reproduced):** on a 1440 × 900 desktop, with `/s/eroor-demo/menu?category=cakes&product=signature-celebration-cake`
  open, five wheel ticks over the sheet moved the **page** by 268 px and the **sheet** by 0 px (it has 71 px of
  hidden content). The checkout dialog also lets the page behind move. `<body>` already has `overflow: hidden`,
  but Lenis still scrolls the page.
- **Root cause:** Lenis (`components/site/SmoothScrollProvider.tsx`) is not told about scrollable dialogs, and its
  required stylesheet is never imported (`grep -rn "lenis.css"` finds nothing).
- **Do** (follows the official Lenis guide in `.claude/skills/lenis/SKILL.md`):
  1. Import `lenis/dist/lenis.css` once, in `SmoothScrollProvider.tsx`.
  2. Add `data-lenis-prevent` to the **scrolling element** inside every sheet/dialog: `components/menu/ProductSheet.tsx`,
     `components/checkout/CheckoutModal.tsx` (and its step bodies), the basket panel `components/menu/TrayPanel.tsx`,
     `components/menu/BoxBuilder.tsx` if it opens as a sheet. Find them with
     `grep -rn "overflow-y-auto\|overflow-auto" components/menu components/checkout`.
  3. Where a sheet opens, call `lenis.stop()` and on close `lenis.start()` using the existing
     `useLenisInstance()` hook exported from `SmoothScrollProvider.tsx`. Always restart on unmount.
  4. Keep the current rules: one frame-loop driver (the GSAP ticker), and Lenis off for reduced motion.
- **Done when:** with a sheet open, wheel over it → the sheet scrolls and `scrollY` does not change; close it →
  page scroll works again; reduced-motion still uses native scroll. Re-run the Playwright check (see §5).

### F3: Make basket and settings buttons big enough to tap

- **Evidence:** `components/menu/TrayPanel.tsx`: − / + are 16 × 16 px (line ~137 and the matching Increase button),
  the bin icons 14 × 14 px (lines ~113–116, ~162–165), "Clear" 29 × 16 px. Kitchen Settings "closed on" checkboxes
  13 × 13 px (26 controls under 24 px, `components/kitchen/SettingsView.tsx` / `SettingsLists.tsx`).
  Also under 24 px: toast "Dismiss notification" 18 × 18 (`components/ui/ToastStack.tsx`), kitchen "Back to site"
  72 × 17 (`components/kitchen/KitchenHeader.tsx`), landing "Designs"/"Log in" links 20 px tall, footer links
  (phone, Instagram, "Open in Google Maps") 20 px tall.
- **Do:** keep the visual size if you like, but give every control a hit area of **at least 44 × 44 px**
  (padding or `min-h-11 min-w-11` plus negative margins so layout does not jump). Make settings checkboxes
  full-width labelled rows. Keep icons and `aria-label`s.
- **Done when:** the tap-target script in §5 reports **0** controls under 24 px and none of the controls listed
  above under 44 px on 390 px width. Update snapshot tests if any.

### F4: Kitchen board: larger text, one main action per order, grouped tabs

- **Evidence:** at 390 px, 259 text elements are 12 px and 65 are 11 px. Each order card shows 5–6 equal buttons
  (Confirm / Mark deposit paid / Mark paid / WhatsApp / Order page / Cancel). `KitchenShell.tsx:117-128` renders
  **11** tabs (Board, Enquiries, Bake list, Customers, Money, Insights, Offers, Feedback, Menu, Share, Settings)
  as one wrapped cluster.
- **Do:**
  1. **Text:** body/secondary text 14 px minimum, order name and amounts 16 px+. No 10–11 px text in
     `components/kitchen/` except tiny status badges (still ≥ 12 px).
  2. **Order card** (`OrderCard.tsx`, `OrderCardActions.tsx`): show **one primary button** for the next step
     (New → "Confirm order" → "Start preparing" → "Mark ready" → "Mark picked up/delivered"). Put the rest
     (Mark paid, Mark deposit paid, WhatsApp, Order page, Cancel) behind a "More" menu or a quiet secondary row.
     Keep WhatsApp one tap away. Cancel stays confirm-protected.
  3. **Tabs:** group into three: **Today** (Board, Bake list, Enquiries), **Business** (Money, Insights,
     Customers, Feedback), **Shop** (Menu, Offers, Share, Settings). Keep counts on Board and Enquiries.
     Keep deep links/state keys working.
  4. Add one visible `<h1>` on desktop (axe `page-has-heading-one` fails at 1440 px) and fix the skipped heading
     level (h3 straight after h1) in Insights and Money views.
- **Done when:** a 390 px screenshot of the board shows legible text, one obvious button per order, and no more
  than 3 top-level tab groups. Existing kitchen tests updated or extended (TDD), nothing renamed that other tests use.

### F5: Demo sign-up and login must not dead-end

- **Evidence:** `/signup` and `/login` in demo mode render a single line ("Sign-up needs live mode. Open the demo
  kitchen"). The landing page has six "Start free" buttons.
- **Do:**
  1. `/signup` in demo mode: render the existing `components/signup/SignupWizard.tsx` with a flag so it **does not call
     `/api/signup`** and stores nothing. The last step says "This is a demo: nothing was saved", with a button to
     the demo kitchen (`/s/candy-demo/kitchen`).
  2. `/login` in demo mode: a short card: "In the demo you can go straight in", button to the demo kitchen.
  3. Live mode behaviour must not change.
- **Done when:** from the landing page, "Start free" leads through the steps to the demo kitchen on a phone.
  Add a test that demo mode never calls the signup API.

---

## Batch 2: Clarity and consistency (P2)

| ID | Where | Do |
| --- | --- | --- |
| **F6** | `components/kitchen/OrderCard.tsx:97` (`{order.fulfilDate} · {slotLabel}`) and the custom-cake form helper (`components/custom/EnquiryForm.tsx` / `EnquiryFulfilmentSection.tsx`, "Minimum 3 days notice (earliest 2026-12-14)") | Show dates as **"Fri 11 Dec"** using `Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })`. Put one helper in `lib/format.ts` and test it (dates near midnight IST). Keep ISO in data. |
| **F7** | Landing: `components/landing/Hero.tsx`, `FinalCta.tsx`, `Pricing.tsx`, `DesignShelf.tsx`; `.btn-sticker` in `app/globals.css` | One main button style and one quiet style, **one height each** (today 52 px and 60 px for the same "Start free"; a third height at 44 px). Pricing cards: filled for the featured plan, quiet for the others, same height. |
| **F9** | `tenants/eroor-demo/config.ts` and `tenants/candy-demo/config.ts`, `sections` array (currently `preloader, hero, deals, occasions, boxes, signatures, …`) | Move `'deals'` (the dark panel that also holds the Swiggy/Zomato links) to after `'signatures'`, so customers see the menu before delivery apps. No component change. |
| **F12** | Menu in Malayalam: "Chef's mix", "Fill box with …", filter button | Add any missing UI strings to `lib/i18n` (English + Malayalam) and use them in `components/menu/BoxBuilder.tsx` / `MenuFilters.tsx`. Category names come from tenant data; if the schema already has Malayalam fields use them, otherwise leave and note it. Ask a Malayalam speaker to review wording. |
| **F13** | `components/checkout/StepHow.tsx:~136` ("Add ₹120 more to unlock delivery (minimum ₹500). Pickup has no minimum.") | Show in the normal muted colour. Use the error colour only when **Delivery** is selected and the minimum is not met. Money via `formatInr`. |
| **F14** | `components/site/Footer.tsx:~113` ("Kitchen board" link) | Render only when not live: `!isLiveMode()` (`lib/repo`). |
| **F15** | `app/(platform)/themes/page.tsx:42` (`text-ink/70`, 4.09:1) | Use `text-steel` (5.1:1 on paper, per `DESIGN.md`). |

Also fix, small: (a) **F10**, `components/site/Footer.tsx:~135`: the huge faded shop name (`-mb-3 … text-cream/12`)
is 1.3–1.4:1 contrast in all 10 designs and read aloud. Add `aria-hidden="true"`. Check the big "4 / 6 / 12" numbers in
`components/site/BoxSizes.tsx`: hide from assistive tech if purely decorative. (b) **F11**: carousel dots in
`SignatureCarousel.tsx` (10–13 px) and header links "Home / Menu / Custom cake" in `components/site/Header.tsx`
(20 px tall) get 44 px hit areas, as in F3. (c) Product sheet heading order: an `h3` follows no `h2`
(`components/menu/ProductSheet.tsx`).

## Batch 3: Polish (P2/P3)

- **F16** `app/globals.css:~280`: the reduced-motion rule sets every animation/transition to `0.01ms`. Keep it for
  movement and scale, but keep short (≤ 120 ms) **opacity** fades so state changes stay visible.
- **F17** `app/globals.css:~272` (`.reveal`, `animation-range: entry 0% entry 55%`): headings are very faint
  while they enter (e.g. "What your customers see" measured 1.57:1 mid-reveal). Start from 50% opacity, or shorten
  to `entry 0% entry 30%`.
- **F8 (optional, do last): remove generic template extras from the shop home**, only these safe parts:
  hide the small pill above the hero headline (`components/site/Hero.tsx`), drop the tiny uppercase kickers
  ("BUILD-YOUR-OWN DESSERT BOX", "HOW IT WORKS", "HOUSE SIGNATURES", "FRESH FROM OUR KITCHEN") so headings stand
  alone, and remove the "01–05" numbers on occasion tiles (`components/site/OccasionTiles.tsx`). Leave the product
  carousel, marquee and spinning badge unless the owner asks. All copy must still come from tenant data or `lib/i18n`.
- **F18 (docs only):** `AGENTS.md` item 5 says Stage 1 has "no GSAP, Lenis, SVG bite-mark preloader, or 3D box-fold"
  and uses shape placeholders, not photos. The code uses GSAP, Lenis, a preloader and real-looking demo photos
  (`public/tenants/eroor-demo/images/*.webp`). Rewrite that item to describe what is true now (GSAP + Lenis allowed
  with reduced-motion support; preloader off by default; demo photos allowed only if their origin is documented),
  and add a "photo origin" line to `README.md` once the owner confirms where the demo photos came from.
  **Do not guess the origin**; leave a clearly marked TODO for the owner.

---

## 3. Suggested commits (one per finding group, tests first)

1. `fix(shop): no forced loading screen (F1)`
2. `fix(shop): sheets and dialogs scroll with Lenis (F2)`
3. `fix(a11y): 44px tap targets in basket, settings, carousel, header (F3, F11)`
4. `feat(kitchen): bigger text, one next-step button, grouped tabs (F4)`
5. `feat(platform): demo sign-up and login walkthrough (F5)`
6. `fix(copy): friendly dates, neutral delivery note, Malayalam strings (F6, F12, F13)`
7. `chore(shop): section order, footer, contrast, button consistency (F7, F9, F10, F14, F15)`
8. `style: motion polish (F16, F17)` and `docs: AGENTS.md matches reality (F18)`

## 4. Out of scope

- No new features, no new pages, no pricing or schema changes (check `docs/superpowers/specs/` before touching
  domain schemas or repository contracts).
- No stock photos. No real shop details. No payment or WhatsApp-number changes.
- Do not change the platform palette or fonts.

## 5. How to check your work

**Automated:** `npm test && npm run typecheck && npm run lint && npm run build`.

**In a browser** (build, then `npm start -- -p 3100`, Playwright is already installed):

- *F2 wheel test:* open `/s/eroor-demo/menu?category=cakes&product=signature-celebration-cake` at 1440 × 900, move the
  mouse over the sheet, `page.mouse.wheel(0, 300)` five times, wait 1.2 s. Expect page `scrollY` unchanged and the
  sheet's `scrollTop` increased.
- *Tap targets:* at 390 × 844 (mobile + touch), collect every `a, button, input, select, textarea, [role=button],
  [role=tab], summary` (skip inline text links) and print any under 44 × 44 (and separately under 24 × 24). Pages:
  `/`, `/s/eroor-demo`, `/s/eroor-demo/menu` with a basket open, `/s/candy-demo/kitchen`, kitchen Settings.
- *Accessibility:* inject `axe-core` and run tags `wcag2a, wcag2aa, wcag21aa, wcag22aa, best-practice` on the same
  pages; target **0 serious or critical** issues (before: contrast on the footer name in every shop, target-size on
  carousel dots, contrast on `/themes`).
- *Look:* take 390 px screenshots of the shop home, basket, checkout step 1–3, kitchen board and landing, and compare with
  `docs/audit/design-2026-12-11/`. Check Malayalam (`lang=ml` cookie) and at least `fresh`, `candy` and `ganache`
  (`/themes/try/<id>` then `/s/eroor-demo`).
- Scroll animations hide content until scrolled into view. Scroll in steps (wheel) before screenshots.

**Score check (optional):** the project has the Impeccable skill in `.claude/skills/impeccable`. Run
`/impeccable audit` and `/impeccable critique` after the work. Starting scores: **14/20** technical and **27/40**
usability. Keep Impeccable's usage data off: `.claude/skills/impeccable/scripts/impeccable telemetry off`, and save
reports in `docs/audit/`, not on its website.

## 6. Reporting back

When finished, reply with: what changed per finding ID, the before/after numbers for tap targets and axe, anything
you chose not to do and why, and any copy that needs a human (Malayalam wording, photo origin).
