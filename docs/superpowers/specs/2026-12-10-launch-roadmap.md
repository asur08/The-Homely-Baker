# Launch plan: everything the first home bakers need (Plans 2 + 3 + 4 + chosen extras)

## Context
- **Plan 1 is done** (branch `claude/zen-wozniak-3dx3a6`). Customers can order through a link, the server re-checks every order, each order has a secret link, and the database keeps each baker's data apart. It has never run on a real database.
- **Not built yet:** a real baker can't sign up, log in, edit their menu, get a personal link, upload photos, or be protected from fake-order spam.
- **You asked for one plan** covering all of Plans 2, 3 and 4, plus the extras the first bakers need.
- **Extras you chose:** a **customer list with birthdays** and a **monthly money report**. Costing and the shopping list wait.
- **Four gaps found earlier are also included:** a cancellation note, a menu editor, a real-database test, and terms/privacy pages.
- **Goal:** 3 pilot bakers in Kochi take most of their orders through their own link for 4 weeks.

## What the codebase already has (reuse, don't rebuild)
- **Kitchen board** (`components/kitchen/KitchenShell.tsx`): tabs held in `useState` (board, enquiries, prep, offers, feedback), plus the "taking orders" toggle and the `subscribe()` refresh. New tabs plug in here.
- **Shop and product rules** (`lib/schemas.ts` `ShopConfigSchema` / `ProductSchema`). Products already draw neutral shape pictures, so **photos are optional** at sign-up.
- **Database ready for logins:** the `staff` table and `is_shop_staff()` rules are in `supabase/migrations/0001_core.sql`. Staff edit rights for shops and products already exist. No login code exists yet.
- **Address lookup for personal links:** `getShopByDomain` (`lib/repo/supabase-shop.ts:82`) and the `shops.custom_domain` column exist. `middleware.ts` does no address lookup yet.
- **Live updates:** the realtime publication in `0003_staff_convert_and_realtime.sql`. The `chime` setting exists, but it has no sound or screen.
- **Totals for reports:** `lib/proof.ts` `computeProofMetrics` gives booked and collected totals for all time. The money report reuses it with a month filter.
- **Photos today:** `lib/image-resize.ts` shrinks a photo in the browser. Photos are then stored as text inside the order. There is no Supabase Storage yet.
- **QR codes:** the `qrcode` package is already installed, for the share kit.
- **Server side:** service-role code in `lib/server/*` and the order and enquiry routes in `app/api/shops/[slug]/*`.

## The stages
Each stage ships on its own and gets its own step-by-step plan file in `docs/superpowers/plans/`. Each is built step by step, with a builder and a checker per step, like Plan 1.

### Stage A — Baker accounts and menu (Plan 2) · about 2 weeks
1. **Login** with Supabase Auth: phone number plus a one-time code. Email magic link is a **fallback**, because Indian SMS needs DLT template registration (see Stage E).
   - Pages: `/login` and `/logout`.
   - A browser and server session helper sits next to `lib/supabase-client.ts`.
2. **Sign-up wizard** at `app/(platform)/signup`, five short screens:
   1. shop name and link name (checked as available; reserved names such as `www`, `api` and `admin` are blocked)
   2. WhatsApp number and UPI ID
   3. FSSAI number (required; the screen explains how to apply)
   4. notice days, closed days, time slots and delivery areas
   5. the first products, with name, price, shape and colour
   - A service-role route creates the `shops`, `staff` and `shop_settings` rows in one step.
   - Every value is checked with the existing zod schemas.
3. **Kitchen behind login.** `/s/[slug]/kitchen` checks the session and the staff row. Anyone else is sent to `/login`. The kitchen then reads live data.
4. **"Menu" tab:**
   - add or edit items, change prices, hide an item, mark it **sold out today**
   - add a festival special
   - The "sold out today" list feeds `soldOutProductIdsByDay` into the date and availability rules, which closes a deferred gap.
5. **"Shop settings" tab:**
   - rules and slots
   - pause message
   - **cancellation and refund policy**: a new optional `policies` field in `ShopConfig`, with sensible preset choices
   - chime on or off
6. **Safety fixes carried over from Plan 1:**
   - staff can't edit an order's id, shop, code, secret token or creation time
   - order updates save only the fields that changed
   - turning an enquiry into an order happens in **one database step**, so it can't create duplicates

### Stage B — The customer's order link (Plan 3) · about 2 weeks
1. **Light order page** for the free and baker plans: fast on cheap phones, no heavy animation. It reuses the menu, tray, checkout and custom-cake parts. The fancy storefront stays for the paid Pro plan.
2. **Malayalam and English switch** on customer pages: a small dictionary of interface words plus a language toggle. Bakers write their item names in whichever language they like.
3. **Personal links** like `name.<domain>`:
   - the middleware reads the address and finds the shop with `getShopByDomain`, handling capital letters and port numbers
   - `/s/<slug>` keeps working and redirects to the personal link once that's live
4. **Live availability.** A public `get_slot_availability(slug, date)` database function lets checkout grey out full slots and sold-out items.
5. **Order page refreshes itself.** The customer's order page asks for an update about every 30 seconds while open, using the secret link.
6. **Order alerts on the baker's phone:**
   - a sound and a browser notification while the kitchen is open
   - the kitchen can be installed as a phone app (web app manifest)
   - live updates only for logged-in staff
7. **Cancellation policy shown at checkout**, with an "I agree" tick, and on the order page.
8. **Share kit** tab in the kitchen:
   - the Instagram bio link
   - copyable WhatsApp quick replies, such as "Here's my menu & order link 👉 …" and "Your deposit link"
   - a printable QR card
9. **Smaller fixes:**
   - product names are copied into each order line, so old receipts keep the name after an item is hidden
   - the Google review window opens before the app saves the click, so phones don't block it
   - search basics: page titles, robots.txt and sitemap, and `noindex` on kitchen and order pages

### Stage C — Photos and safety (Plan 4) · about 1.5 weeks
1. **Real photo uploads** to Supabase Storage, for product photos and custom-cake reference photos.
   - The browser gets a signed upload link from the server, after `resizeImageToDataUrl`.
   - Limits: images only, 2 MB after shrinking, at most 3 per enquiry.
   - Orders store a link to the photo, not the photo itself. The "photo attached" wording becomes true.
2. **Protection against fake-order flooding:**
   - a cap on request size in `lib/server/json-route.ts`
   - per-IP and per-shop rate limits, using a small rate-limit table and function in Postgres (no new service)
   - quantity at most 50, length limits on every text field
   - photo links accepted only from our own storage
3. **Money and status checks** in the database: deposit ≤ quote and ≤ total, and allowed values only for order status and payment status.
4. **Security and upkeep:**
   - security headers, including a referrer policy that protects the secret link
   - the `server-only` package
   - `next` and `zod` upgrades (audit finding 6)
   - remove `react-hook-form` and `@hookform/resolvers`
   - `PageTransition` uses the theme colours
   - GitHub Actions running the test, type, lint and build checks
5. **Terms and privacy pages** on the main site, linked from checkout and sign-up.

### Stage D — Extras for the first bakers · about 1 week
1. **Customer list**, a new "Customers" kitchen tab:
   - built from past orders and enquiries, grouped by WhatsApp number (cleaned with `lib/phone.ts`)
   - shows each customer's name, number of orders, total spent, last order and favourite item
   - one-tap WhatsApp to the customer
2. **Birthdays and anniversaries:**
   - an optional checkout question: "Is this for a birthday or anniversary? Remind me next year", with the person's name, date and a consent tick
   - saved on the order (or a small `occasions` table)
   - an **"Coming up in the next 14 days"** list in the Customers tab, with a ready-written WhatsApp message to send by hand
3. **Monthly money report**, a new "Money" kitchen tab:
   - per month: orders, money booked, money collected, **deposits still owed** (with names), cancellations and best sellers
   - reuses `computeProofMetrics` logic with a date filter
   - expenses entered by hand in a small `expenses` table (date, item, paise), protected by the same staff rules
   - profit = collected minus expenses
   - download as CSV

### Stage E — Pilot setup (needs your accounts and money) · about 1 week, alongside Stage D
These need **your approval**, because they create paid accounts or public things. I'll prepare the steps and you click.
- **Accounts:** a Supabase project (free tier first) and Vercel hosting (Pro plan, about $20/month, because the free plan doesn't allow business use).
- **Domain:** buy a domain and set up wildcard DNS for personal links.
- **SMS login codes:** a provider such as MSG91 or Twilio, plus DLT template registration. **This can take days to weeks; start it in week 1.** Until it's ready, use email login.
- **Two-phone test** on the real setup (the README check).
- **Onboarding:** sign up the 3 pilot bakers with them, print their QR cards, and add their link to their Instagram bio.

**Total estimate:** about 6–8 weeks of building, plus Stage E alongside. This is a guess; the step-by-step plans will make it firmer.

## Not in this plan (after the pilot)
- Automatic payment confirmation through a payment gateway, and automatic WhatsApp reminders sent for the baker (spec Phase 2).
- Costing and recipes, shopping list, delivery-rider help.
- The AI chat helper (Phase 3) and the public baker directory (Phase 4).
- Charging the monthly fee. The pilot is free.
- For now we manage bakers through the Supabase dashboard; there's no admin panel.

## Files most affected
- **New:**
  - `app/(platform)/signup/*`, `app/(platform)/login/*`, `app/(platform)/terms`, `app/(platform)/privacy`
  - `components/kitchen/` tabs: Menu, Settings, Share kit, Customers, Money
  - `lib/auth/*`, `lib/i18n/*`
  - `app/api/uploads/*`, `app/api/signup/*`
  - migrations 0004 onward (grants, convert function, availability function, rate limits, expenses, occasions, constraints)
- **Changed:**
  - `middleware.ts`
  - `lib/schemas.ts` and `lib/types.ts` (`policies` field, occasion fields)
  - `app/s/[slug]/kitchen/page.tsx`
  - checkout components (policy tick, occasion question)
  - `lib/server/json-route.ts`
  - `lib/repo/supabase-*.ts` (staff writes, auth-aware client)

## How we'll check it works
- **Every step:** `npm test && npm run typecheck && npm run lint && npm run build` must pass.
- **Database rules:** each new table and function gets PGlite tests, including "baker A can't touch baker B" and "a customer without the secret link can't read anything".
- **End of Stage A:** a new baker signs up, adds 3 items and logs in on a second phone. A stranger opening `/kitchen` is sent to the login page.
- **End of Stage B:** on a real phone, the customer opens `name.<domain>`, sees a full slot greyed out, switches to Malayalam, agrees to the cancellation note and places an order. The baker's phone chimes, and the customer's page updates when the baker marks it ready.
- **End of Stage C:** a reference photo uploads and shows on the kitchen card. Sixty fast fake orders from one address get blocked.
- **End of Stage D:** the Customers tab shows a repeat customer and an upcoming birthday. The Money tab's totals match a hand count for a test month.
- **Stage E:** the two-phone test on the real setup, recorded in a short note.

## Next step after you approve
Write the detailed step-by-step plan for **Stage A**, save and push it, then build it step by step with a check after each step, like Plan 1. Stages B, C and D follow the same way.
