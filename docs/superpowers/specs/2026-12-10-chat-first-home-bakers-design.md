# Design: Chat-first ordering for home bakers

**Date:** 2026-12-10 · **Status:** Approved by product owner
**Relationship to earlier spec:** `2026-12-04-kochi-bakery-platform-design.md` now describes the **Pro** tier (full website for bakeries and cafés).

## Context — why we're changing direction

- **Today's product:** each bakery gets its own fancy website (`/s/<shop>`), with menu, checkout, custom-cake form, UPI page and kitchen board. It costs the owner ₹12,000 setup + ₹1,500/month, and orders are still only saved in the customer's browser (audit finding 1).
- **New insight (Vinnie Lauria reel):** many small sellers run their whole business on Instagram DMs, WhatsApp and UPI, with no website. Home bakers in Kerala are a clear example.
- **Decision:** target **home bakers** first. Start with **Way B** (chat stays the front door, and the baker sends customers one link to a small order page). Add **Way C** (an AI that takes orders inside the chat) later.
- **Pricing:** free to start, then a small monthly fee.
- **Bakeries:** the full website stays as a **premium (Pro) upgrade** for bigger bakeries and cafés.
- **Outcome:** a home baker signs up in 5 minutes, puts one link in their Instagram bio and WhatsApp replies, and stops losing orders in chats.

### Honest correction
"There's no platform for home bakers" is not quite true. Apps already exist: BakersHub, BakeBook, Baery, BakersPro, Bake Ahoy, and Rememo (₹799/month, aimed at cake shops). Most are **order notebooks for the baker**. None clearly gives the **customer** a simple order-and-pay link that plugs into the baker's WhatsApp and Instagram, with notice-period rules, deposits and a live kitchen board. That narrower gap is ours. We should also aim to be the friendliest choice for **Kerala** home bakers: Malayalam text, Kochi delivery areas and UPI-first payment.

## Approaches considered
- **A. Keep the website product.** Already built, but the most expensive for the baker and the hardest to sell to home bakers.
- **B. Chat front door + order link (chosen first).** The baker keeps WhatsApp and Instagram, and sends one link to a phone-friendly order page that feeds a kitchen board with UPI deposits. It's cheap to build because it reuses existing code, and it needs no messaging API at first.
- **C. AI order helper inside the chat (chosen for later).** Closest to the reel, but costly and risky (wrong AI prices). It will be built on top of B's rules and data.

## 1. Key answers
**Does every baker need their own website?** No. Every baker gets a free **order page**, which is one link like `ammascakes.{platform}.in`. It shows their menu, lets customers pick a date, order or ask for a custom cake, and pay by UPI. That link goes in the Instagram bio and in WhatsApp replies.

**Is chat alone enough?** Not for cakes. Dates, flavours, weights, messages on the cake, addresses and deposits get lost in chats. The order page is the "form" the chat points to. In Way C, an AI helper fills that form for the customer inside the chat.

**What happens to the website we built?** Almost all of it is reused:

| What we built | What it becomes |
|---|---|
| Menu, product sheet, tray, checkout (`components/menu/*`, `components/checkout/*`) | The free **order page** (lighter, faster version) |
| Custom cake form (`components/custom/*`) | The **"Ask for a cake" link** |
| Order status + UPI page (`components/order/*`, `lib/upi.ts`) | The **"Track & pay" link** sent in WhatsApp |
| Kitchen board, prep list, quotes, offers (`components/kitchen/*`) | The **baker's app** (installable from the browser) |
| Animated storefront home (Hero, carousel, GSAP, box transition) | The **Pro website** for bakeries and cafés |
| Platform landing page (`app/(platform)/page.tsx`) | Baker sign-up page, later a **"Kochi home bakers" directory** |
| Price, date, slot and UPI rules (`lib/pricing.ts`, `lib/lead-time.ts`, `lib/slots.ts`, `lib/upi.ts`) | The "brain" that keeps every order correct, including for the AI |

## 2. Business model
- **Free plan:** up to ~20 orders a month, one order page, kitchen board, UPI links.
- **Home Baker plan:** about ₹299–₹499/month. Unlimited orders, custom-cake quotes with deposits, automatic WhatsApp updates (Phase 2), and the AI helper (Phase 3).
- **Pro (bakeries and cafés):** the full branded website plus everything above, at roughly current pricing.
- **Billing:** collect fees by hand over UPI at first, and automate billing only after 30–50 paying bakers.
- **Running costs (estimates, verify at sign-up):**
  - Vercel Pro: about $20/month (the free plan doesn't allow commercial use).
  - Supabase: free, then about $25/month.
  - Domain: about ₹1,000/year.
  - SMS login codes: a few paise each.
  - WhatsApp utility messages: about ₹0.12 each (Phase 2).

## 3. Phases

### Phase 0 — Prove it (1–2 weeks)
1. Interview 15–20 Kochi home bakers: how orders come in, hours spent replying, what goes wrong, and willingness to pay ₹399/month.
2. Run one baker's orders by hand for a week. Every repeated step becomes a feature.
3. Fix audit findings 2 (real bakery details in the demo) and 5 (false "photo attached" message).
4. **Success:** 10 or more bakers say yes, and 3 agree to a free pilot.

### Phase 1 — Way B: the order link (about 4–6 weeks)
1. Shared database (Supabase) + phone-number login. Per-shop isolation with RLS (audit findings 1 and 3).
2. A 5-minute sign-up wizard, which replaces "add a code file and redeploy". It asks for:
   - shop name and link name
   - WhatsApp number and UPI ID
   - FSSAI number
   - notice days and delivery areas
   - up to 10 products with photos
3. Light order-page template: fast on cheap phones, Malayalam/English, no heavy animation.
4. Each baker gets their own subdomain via host-based middleware.
5. Orders arrive live on the baker's board with sound and notification. The customer keeps the "send on WhatsApp" button.
6. Deposits via the existing UPI link and QR. The baker marks orders paid by hand.
7. Photos are uploaded to Supabase Storage.
8. Safety: secret order-link tokens, server-side re-checks (price, date, slot, daily limit, paused, minimum order) and library upgrades.
9. Share kit:
   - Instagram bio link
   - WhatsApp quick-reply text
   - printable QR code
10. **Success:** 3 pilot bakers take 80% or more of their orders through the link for 4 weeks.

### Phase 2 — Make it sticky (months 3–5)
- Automatic WhatsApp updates to customers (confirmed, ready, balance due) via the WhatsApp Business Platform.
- Instagram "comment CAKE → get my order link" (one private reply per comment; 24-hour messaging window).
- Automatic payment confirmation through a gateway (e.g. Razorpay or Cashfree).
- Customer list, reminders (birthdays, repeat orders) and monthly earnings.
- Launch the Pro website and start charging.

### Phase 3 — Way C: AI order helper (month 6 onward)
- An AI in WhatsApp and Instagram answers questions and collects order details.
- **The AI never invents prices or dates.** It calls `recalculateOrderTotals` and `calculateEarliestDates`.
- Custom quotes still need the baker's approval.
- WhatsApp has banned general-purpose AI chatbots since 15 Jan 2026. Business-specific sales and support bots are allowed. Ours is a business bot and discloses that it's automated.
- **Why ours beats Meta's free Business AI:** ours knows the baker's calendar, notice periods, slot capacity and deposits.

### Phase 4 — Bring them customers (later)
- A "Kochi home bakers" directory by area and occasion, so bakers get new customers.

## 4. Technical plan for Phase 1
**Reuse as-is:**
- `lib/pricing.ts`
- `lib/lead-time.ts`
- `lib/slots.ts`
- `lib/upi.ts`
- `lib/whatsapp.ts`
- `lib/order-code.ts`
- `lib/proof.ts`
- `lib/schemas.ts`

The `ShopRepository` and `OrderRepository` interfaces in `lib/repo/types.ts` stay the same.

**New:**
- `supabase/migrations/*`: shops (`plan: free|baker|pro`, `custom_domain`), products, orders (`access_token`), enquiries, staff and settings, with per-shop RLS.
- `lib/repo/supabase.ts`: live repositories plus `getShopByDomain()`.
- `app/(platform)/signup/*`: the onboarding wizard.
- Server actions for `createOrder` and `createEnquiry`, with all re-checks.
- A photo upload route (Supabase Storage).
- A lite order-page layout, selected by `plan`.

**Change:**
- `lib/repo/index.ts`: turn on live mode.
- `middleware.ts`: map the host address to a shop, keep `?shop=` for testing, and redirect `/s/<shop>` to the subdomain.
- `lib/schemas.ts`: add `plan` and Malayalam text fields.
- `app/s/[slug]/(site)/order/[code]/page.tsx`: require the token.
- `components/site/PageTransition.tsx`: use theme colours.
- Remove `react-hook-form` and `@hookform/resolvers` (unused).

**Keep:** the browser-only demo mode for offline sales demos.

## 5. Risks
- **Meta's free Business AI.** Focus on baker-specific scheduling, deposits and quotes.
- **Existing home-baker apps.** Win on the customer link + WhatsApp/Instagram + Kerala focus.
- **Willingness to pay.** Free plan first, and charge after value is shown.
- **WhatsApp/Instagram rule and price changes.** Phase 1 needs neither API.
- **Legal.** Remind bakers about FSSAI registration.

## 6. Verification (Phase 1)
- `npm test && npm run typecheck && npm run lint && npm run build` pass.
- **Two-phone test:**
  1. The customer orders a cake with a photo and deposit, and pays via UPI.
  2. The order appears live on the baker's board.
  3. The baker marks it paid.
  4. The customer's track link updates.
- **Isolation:** baker A can't see baker B's data, and a guessed order link without its token shows nothing.
- **Server checks:** a past date, a full slot, a paused shop or an edited price are rejected.
- **Pilot metrics:** orders per week through the link, and hours saved per baker.

## Sources
- Vinnie Lauria reel: https://www.instagram.com/reel/DgvFL0Ds30V/
- Meta, Business AI on WhatsApp in India: https://about.fb.com/news/2026/05/introducing-business-ai-on-whatsapp-for-small-businesses-in-india/
- WhatsApp general-purpose chatbot ban: https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform
- WhatsApp pricing: https://developers.facebook.com/docs/whatsapp/pricing
- Instagram Messaging API: https://developers.facebook.com/docs/instagram-messaging/overview
- Home-baker apps: https://www.bakebookapp.com/ · https://www.rememo.in/ · https://play.google.com/store/apps/details?id=com.dynamiclabz.bakershub
- FSSAI for home bakers: https://cleartax.in/s/home-bakers-fssai-registration
