# Design audit of the `{PLATFORM}` app

**Date:** 11 Dec 2026 · **Code checked:** branch `claude/ecstatic-ptolemy-2nptnx`, commit `55d8694`
**Pages checked:** platform (landing, sign-up, login, designs, privacy); demo shops `eroor-demo` and
`candy-demo` (home, menu, cake options, basket, checkout steps, custom cake, order status); kitchen board
(board, insights, menu, money, settings); all 10 shop designs; Malayalam mode. Phone (390px) and desktop (1440px).

**How it was checked:** the four new design skills in `.claude/skills/`:
- **Impeccable** `audit` (technical score out of 20) and `critique` (usability score out of 40), plus its
  automatic scanner on the code and on 5 live pages.
- **UI UX Pro Max** priority checklist (accessibility, touch, type, forms, navigation).
- **Taste Skill** browser checker (`consistency.mjs`) on the landing page and a shop home.
- **Lenis** authors' guide, compared with `components/site/SmoothScrollProvider.tsx`.
- Also: 70 page views captured with Playwright, the axe accessibility scanner on every one, and checks for
  sideways scrolling, small tap targets and console errors.

Method note: Impeccable normally runs its critique as two separate helper agents. Here one reviewer did
both parts in turn (`⚠️ DEGRADED: single-context`), so treat the usability scores as one opinion.
Impeccable's usage data was switched off and its reports were not uploaded; everything stays in this repo.

Screenshots are in [`design-2026-12-11/`](design-2026-12-11/).

---

## 1. The big picture

- **The platform pages are the strongest part.** They follow `DESIGN.md` closely: the Wada No. 263
  colours, rounded Malayalam-friendly type, flat cards, real app screenshots, honest placeholders. They look
  made for Kerala home bakers, not like a startup template.
- **Ordering works well.** Three clear checkout steps, a progress bar, past-cutoff and closed days greyed out
  with the reason, "8 left" on slots, a basket bar that stays at the bottom. Malayalam switches the whole page.
- **The shop pages look polished but generic.** Small capital labels above headings, numbered "01–05" cards,
  a scrolling ribbon of products and a spinning "since 2021" badge are what every premium bakery template
  does. They could be any bakery anywhere.
- **Five things hurt real people today** (see "Fix these first"): a forced 2–3 second loading screen, an
  options panel that won't scroll with a mouse wheel, tiny basket buttons, small crowded text on the
  kitchen board, and "Start free" leading nowhere in the demo.

### Scorecard

**Impeccable audit (technical): 14 / 20 — Good**

| # | Area | Score | One-line reason |
|---|---|---|---|
| 1 | Accessibility | 3 / 4 | Contrast is good almost everywhere; some tap targets are tiny and decorative text isn't hidden |
| 2 | Speed | 2 / 4 | A forced 1.75–3.4 s loading screen on each shop's first open |
| 3 | Colours and design tokens | 4 / 4 | Only 3 hard-coded colours in all components; all 10 designs pass text contrast |
| 4 | Phones and screen sizes | 3 / 4 | No sideways scrolling anywhere; small buttons in basket and settings |
| 5 | Looks made for this product | 2 / 4 | Platform yes; shop pages use stock template patterns, and code disagrees with `AGENTS.md` |

**Impeccable critique (usability, Nielsen's 10 rules): 27 / 40 — Acceptable, close to Good**

| # | Rule | Score | Key issue |
|---|---|---|---|
| 1 | Show what's happening | 3 | Good step bars and toasts; the loading screen hides the page for no reason (F1) |
| 2 | Speak the user's language | 3 | Plain words and Malayalam; kitchen shows dates as `2026-12-11` (F6) |
| 3 | Easy to undo and leave | 3 | Back, close and clear everywhere; demo sign-up is a dead end (F5) |
| 4 | Consistency | 2 | 4 button styles on the landing page; Malayalam only half done (F7, F12) |
| 5 | Prevent mistakes | 3 | Closed days and cutoffs are blocked; delivery note looks like an error (F13) |
| 6 | Show, don't make people remember | 3 | Basket and slot always visible |
| 7 | Shortcuts for regulars | 2 | Kitchen has 11 equal tabs and no "what's next today" view (F4) |
| 8 | Calm, focused screens | 2 | 5–6 equal buttons on every order card; template extras on shop home (F4, F8) |
| 9 | Help people recover from errors | 3 | Clear "order not found" message with a way back |
| 10 | Help and guidance | 3 | Good FAQ; WhatsApp help still a placeholder (expected for now) |

---

## 2. Fix these first

### F1 · P1 · A 2–3 second loading screen on every shop's first visit
![Loading screen covering the order page](design-2026-12-11/05-preloader-covering-order-page.jpg)

- **Where:** `components/site/Preloader.tsx:37-38` (minimum 1.75 s, maximum 3.4 s, then about 0.9 s of
  curtain animation). Both demo shops turn it on (`tenants/*/config.ts`, `preloader: { enabled: true }`).
- **What happens:** the first time a customer opens a shop link in a browser session, the bite-mark logo
  covers the page, even when the page is already loaded. This includes the order-status link the baker sends
  on WhatsApp.
- **Why it matters:** customers arrive from WhatsApp and Instagram on phones. Three seconds of waiting before
  seeing a cake is when people give up. It also breaks the `AGENTS.md` Stage 1 rule ("no SVG bite-mark preloader").
- **Fix:** turn it off by default. If kept, show it only while something is really loading, for at most
  about 300 ms, and never on order-status pages.

### F2 · P1 · On a computer, the cake options panel won't scroll with the mouse wheel
- **Where:** `components/site/SmoothScrollProvider.tsx` (Lenis smooth scroll) with
  `components/menu/ProductSheet.tsx` and `components/checkout/CheckoutModal.tsx`.
- **What happens (tested):** with "Signature Celebration Cake" open on a 1440 × 900 screen, five wheel turns
  moved the page behind by 268px and the panel by 0px. The checkout window also lets the page behind move.
- **Why it matters:** desktop customers (office orders, gifting) can't reach the lower options with their
  mouse wheel.
- **Fix (from the Lenis guide):** import `lenis/dist/lenis.css` once (it is not imported anywhere); add
  `data-lenis-prevent` to the scrolling part of each sheet and dialog; call `lenis.stop()` when one opens and
  `lenis.start()` when it closes.

### F3 · P1 · Tiny buttons in the phone basket and kitchen settings
![Basket on a phone](design-2026-12-11/07-basket-tiny-buttons.jpg)

- **Where:** `components/menu/TrayPanel.tsx:137`, `:162` (− and + are 16 × 16px, the bin is 14 × 14px,
  "Clear" is 29 × 16px). Kitchen Settings closed-day checkboxes are 13 × 13px (26 controls under 24px).
- **Why it matters:** these are the buttons people press most while ordering, on phones, with thumbs. The
  standard is at least 44 × 44px (WCAG 2.2 minimum is 24px).
- **Fix:** keep the small icons but give each a 44px tap area; make the settings checkboxes full-row tap targets.

### F4 · P1 · The kitchen board is small, crowded text for a busy baker
![Kitchen board on a phone](design-2026-12-11/04-kitchen-board-phone.jpg)

- **Where:** `components/kitchen/OrderCard.tsx`, `components/kitchen/KitchenShell.tsx:117-128`.
- **What:** on a phone, 259 bits of text are 12px and 65 are 11px. Each order card has 5–6 buttons of
  equal weight (Confirm, Mark deposit paid, Mark paid, WhatsApp, Order page, Cancel), and there are 11 tabs
  in one wrapped cluster.
- **Why it matters:** a home baker checks this with flour on their hands, at arm's length, between batches.
  They need "what do I do next" in one glance.
- **Fix:** body text 14–16px. One main button per card for the next step (Confirm → Start preparing →
  Mark ready), the rest under "More". Group the tabs: Today (Board, Bake list), Business (Money, Insights,
  Customers), Shop (Menu, Offers, Share, Settings, Feedback).

### F5 · P1 (demo) · "Start free" leads to a dead end in the demo
- **Where:** `/signup` and `/login` in demo mode show one line: "Sign-up needs live mode."
- **Why it matters:** the landing page has "Start free" six times. A baker you show the demo to taps it and
  hits a blank page, at the moment they're most interested.
- **Fix:** in demo mode, walk through the sign-up steps with sample data (nothing saved), then open the demo
  kitchen. Or say clearly "Sign-up opens soon — here's the kitchen you'd get" with the WhatsApp contact.

---

## 3. Other findings

| ID | P | Where | What's wrong | Fix |
|---|---|---|---|---|
| F6 | P2 | `components/kitchen/OrderCard.tsx:97`; custom-cake form helper | Dates shown as `2026-12-11` and "earliest 2026-12-14" | Show "Fri 11 Dec" in IST with `Intl.DateTimeFormat('en-IN')` |
| F7 | P2 | Landing page | Taste checker: 4 button styles; "Start free" in two looks (filled and outline) and two heights (52px, 60px) | One main and one quiet button, one height each |
| F8 | P2 | Shop home (`components/site/*`) | Template tells: pill above the headline, small capital labels ("HOUSE SIGNATURES", "HOW IT WORKS", 11px), numbered 01–05 cards with arrows, endless product ribbon (`SocialMarquee.tsx:35`), spinning badge | Drop the labels and numbers; let the products, Malayalam names and Kochi places carry the identity |
| F9 | P2 | Shop home, section 2 (`DealsAndApps.tsx`) | Before seeing the menu, customers are pointed to Swiggy and Zomato | Move the delivery-app links below the menu or into the footer |
| F10 | P2 | `components/site/Footer.tsx:135` | The giant faded shop name is 1.3–1.4:1 contrast and is read aloud by screen readers (every shop, all 10 designs; flagged by the scanner). The big "4 / 6 / 12" box numbers look decorative too but were not flagged, so check them | Add `aria-hidden="true"` to decorative text |
| F11 | P2 | Desktop shop | Carousel dots 10–13px; header links "Home", "Menu", "Custom cake" are 20px tall | Larger hit areas (24px minimum, 44px better) |
| F12 | P2 | Menu in Malayalam | "Chef's mix", category chips and some button labels stay in English | Add the missing strings to `lib/i18n` |
| F13 | P2 | `components/checkout/StepHow.tsx:136` | "Add ₹120 more to unlock delivery" shows in red while Pickup is chosen, so it reads like an error | Neutral colour; red only if they pick Delivery |
| F14 | P2 | `components/site/Footer.tsx:113` | Customers see a "Kitchen board" link in the shop footer | Remove it from the customer footer |
| F15 | P2 | `app/(platform)/themes/page.tsx:42` | Group descriptions are 4.09:1 contrast (needs 4.5:1) | Use `text-steel` or full ink |
| F16 | P3 | `app/globals.css:280` | Reduced-motion rule cuts every transition to 0.01ms, so useful fades become jumps | Keep short opacity fades; remove only movement |
| F17 | P3 | `.reveal` in `app/globals.css:272` | Scroll-linked reveal leaves headings faint (1.6:1) while they enter, e.g. "What your customers see" | Shorter range (entry 0–30%) or start from 40% opacity |
| F18 | P3 | `AGENTS.md` vs code | `AGENTS.md` Stage 1 says no GSAP, no Lenis, no bite-mark preloader, and shape placeholders instead of photos. The shop uses all of these, with photo-style images in `public/tenants/eroor-demo/images/` | Decide which is true and update `AGENTS.md` or the code. Confirm where the demo photos came from and that we may use them |

Impeccable's scanner also flagged bounce easing (`app/globals.css:123`). That is on purpose (`DESIGN.md`
and `lib/motion.ts`: playful designs bounce), so it is not counted as a problem.

---

## 4. What each skill added

**Lenis guide vs our setup**

| Check | Result |
|---|---|
| One frame-loop driver (GSAP ticker, `lagSmoothing(0)`) | ✅ Correct |
| Reduced motion | ✅ Lenis is switched off entirely |
| `lenis/dist/lenis.css` imported | ❌ Missing (F2) |
| Scrollable sheets and dialogs marked `data-lenis-prevent`, or `stop()` / `start()` | ❌ Missing (F2) |
| Anchor links | n/a (the shop has no in-page anchors) |

**UI UX Pro Max checklist (top priorities)**
- Accessibility: contrast ✅; labels ✅; decorative text hidden ❌ (F10).
- Touch: 44px targets ❌ (F3, F11).
- Type: body text 12px or larger ⚠️ (kitchen is mostly 11–12px, F4).
- Forms: visible labels ✅; phone keyboard on WhatsApp fields (`type="tel"`) ✅.
- Navigation: 5 or fewer main tabs ❌ (kitchen has 11, F4).

**Taste Skill checker** (built for marketing sites, so many of its "fails" are its own house style and were
ignored, such as "every section needs a picture"). Useful catches: mixed button styles (F7), faint headings
during scroll reveals (F17), the product ribbon and tilted cards (F8).

---

## 5. What's working (keep doing this)

1. **Platform look is authored, not generic.** Wada No. 263 palette, Baloo Chettan 2 + Noto Sans Malayalam,
   no shadows, real app screenshots in phone frames, and plain sentences ("Chats are great for talking.
   Not for keeping orders.").
2. **Checkout reduces mistakes.** Past-cutoff days say "Past 11:00 cutoff", closed days say "Closed", slots
   show how many are left, and the earliest slot is shown in the basket.
3. **Solid foundations.** No sideways scrolling on any page at 390px, no console errors, all 10 shop designs
   pass text contrast, almost no hard-coded colours, reduced motion turns off smooth scroll and reveals,
   and the Malayalam switch covers the whole page.

![Ordering flow on a phone](design-2026-12-11/03-ordering-flow-phone.jpg)

---

## 6. People walking through it

- **Customer opening a WhatsApp link on a budget Android phone:** waits about 3 s for the loading screen
  (F1), then has an easy time. Basket − and + are hard to hit (F3).
- **Home baker at the oven checking the board:** small text, six buttons per order, eleven tabs (F4).
  Dates in `2026-12-11` form (F6).
- **Office manager ordering on a laptop:** opens a cake, can't wheel down to the options (F2).
- **Baker trying the demo after a sales chat:** taps "Start free" and hits a dead end (F5).
- **Screen-reader user:** hears the shop name twice in the footer, once as a faded decoration (F10).

---

## 7. Recommended next steps

1. **[P1] `/impeccable optimize`:** remove or shorten the shop loading screen (F1).
2. **[P1] `/impeccable harden`:** fix wheel scrolling in sheets and dialogs with Lenis (F2).
3. **[P1] `/impeccable adapt`:** 44px tap areas in the basket, settings and carousel (F3, F11).
4. **[P1] `/impeccable distill`, then `/impeccable typeset`:** one next-step button per order card, grouped
   tabs, larger kitchen text (F4).
5. **[P1] `/impeccable onboard`:** a demo sign-up that doesn't dead-end (F5).
6. **[P2] `/impeccable clarify`:** friendly dates, a neutral delivery note, missing Malayalam text (F6, F12, F13).
7. **[P2] `/impeccable quieter`:** remove template extras from the shop home; move delivery-app links down (F8, F9, F14).
8. **[P2] `/impeccable polish`:** button consistency, decorative text hidden, contrast fixes (F7, F10, F15–F17).
9. **Docs:** settle the `AGENTS.md` vs code conflict on motion and photos (F18).

Re-run `/impeccable audit` and `/impeccable critique` after fixes to compare scores.
