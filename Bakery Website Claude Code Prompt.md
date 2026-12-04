# Build Brief: Pre-Order Website Platform for Bakeries (Kochi Edition)

> **How to use this file**
> 1. Make an empty project folder and save this file in it as `CLAUDE.md` (or paste it into Claude Code as your first message).
> 2. Replace `{PLATFORM}` everywhere with the platform name you choose.
> 3. Fill in **Section 16, Shop Config** for your first shop, or keep the two example shops for a demo build.
> 4. Tell Claude Code: *"Read CLAUDE.md and start Phase 1. Stop after each phase so I can check it."*
>
> The quality bar and the signature interactions were reverse-engineered from a cookie-shop site SiteKeep built for "crumb and dough" in Melbourne. This brief widens that idea to **any bakery**: cookies, cakes, puffs, breads, hampers and custom cakes. Copy the *ideas and polish*, never that site's brand, names, photos or text.

---

## 1. What we are building, and why

### 1.1 The positioning (it shapes every decision below)

- We are **not** competing with Swiggy or Zomato for quick snack orders. Those apps win on discovery and impulse.
- We **replace Instagram DMs and phone calls for planned orders**: birthday and custom cakes, festive pre-orders (Christmas plum cake, Onam, Eid, Vishu), gift boxes and hampers, office and bulk orders. These are booked days ahead, cost more per order, and already come to the shop directly.
- The site works **alongside** the delivery apps. Every shop page shows "Want it in 30 minutes? Order on Swiggy / Zomato" links (from config) for impulse buyers, while the site handles pre-orders.
- The message to shop owners: **"Your DMs, but they fill themselves in."** Customers pick items, date and time in 3 taps; the shop gets a clean order on a kitchen board and a WhatsApp message.

### 1.2 What it is

**One platform (`{PLATFORM}`), many shops.** One codebase serves every client bakery. Each shop gets its own branded site on its own address (`shopname.{platform-domain}` or the shop's own domain), with its own colours, fonts, photos, products and rules. Adding a new shop means adding config and content, with **no component code changes**.

Each shop has three parts:

1. **Storefront (public):** an animated home page arranged by **occasion**, showing the shop's signature items.
2. **Menu and order flow (public):** a category menu with four ways to order (Section 5). Everything goes into one **tray**, then a 3-step checkout with no account and no online card payment, confirmed on WhatsApp. Custom cakes go through an **enquiry form** instead.
3. **Kitchen board (private):** the baker sees orders and enquiries land live and moves them through New → Preparing → Ready → Handed over. It also has a prep list and a run sheet.

**The quality bar:** award-level polish, meaning smooth scroll, purposeful animation, crisp product cut-outs, and the same experience on a 375 px phone as on a 1440 px laptop.

---

## 2. Tech stack (use exactly this unless I approve a change)

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | **Next.js 15 (App Router) + TypeScript (strict)** | Routing, middleware for multi-shop, image optimisation |
| Styling | **Tailwind CSS v4** with CSS variables for theme tokens | Each shop re-themes from config |
| Animation | **GSAP 3** + **ScrollTrigger** + **Flip** (+ MotionPathPlugin) | Scroll-linked animation, pinning, FLIP moves |
| Smooth scroll | **Lenis** (synced to GSAP's ticker) | Floaty premium scroll |
| UI state | **Zustand** (tray store, persisted to `localStorage` per shop) | Small, simple |
| Forms | **React Hook Form + Zod** | Validation |
| Database / realtime / auth / files | **Supabase** (Postgres, Realtime, Auth email OTP, Storage) | Live orders, per-shop data, photo uploads |
| Icons | **lucide-react** | Clean line icons |
| Fonts | `next/font` (Google Fonts) | No layout shift; each shop picks from an allowed font list |
| Hosting | **Vercel** (wildcard subdomain + custom domains) | Multi-shop hosting |

**Demo mode:** with env `NEXT_PUBLIC_DATA_MODE=demo`, run with **no Supabase**. Shops come from files in `/tenants`, orders live in `localStorage`, and open tabs sync with `BroadcastChannel`, so a sales demo works offline. With `NEXT_PUBLIC_DATA_MODE=live`, everything comes from Supabase. Put both behind repository interfaces: `ShopRepository` (`getShopBySlug`, `getShopByDomain`, `listProducts`) and `OrderRepository` (`createOrder`, `createEnquiry`, `listOrders`, `updateStatus`, `subscribe`).

---

## 3. Multi-shop setup

- **Middleware** reads the request host. It maps `slug.{platform-domain}` → shop slug, or a custom domain → shop (through a `domains` lookup), then rewrites internally to `/s/[slug]/...`. In local dev, use `?shop=slug` or `slug.localhost:3000`.
- **Shop data per shop:** `config` (identity, theme, rules), `products`, `categories`, `occasions`, `copy` and images. In demo mode, these live in `/tenants/<slug>/` files. In live mode, they live in Supabase tables keyed by `shop_id`.
- **Isolation:** every query is filtered by `shop_id`; RLS enforces it (Section 12). Tray storage keys are namespaced: `tray:<slug>`.
- **Platform root** (`{platform-domain}` with no subdomain): a simple marketing page for `{PLATFORM}` ("Pre-order websites for bakeries in Kochi"), with a demo link and a "Get your shop online" WhatsApp button. Later phase: a shared **Kochi directory** listing all shops on the platform by occasion and area.
- **Two example tenants** ship in `/tenants` to prove the template flexes:
  - `cookie-studio`: a cookie-only shop (box builder only; looks like the reference reel).
  - `kochi-bakehouse`: a full bakery (cakes, box items, puffs and breads, festive items, custom cakes).

---

## 4. Project structure

```
/middleware.ts                    → host → shop slug rewrite
/app
  /(platform)/page.tsx            → {PLATFORM} marketing page
  /s/[slug]/(site)/page.tsx       → Shop home
  /s/[slug]/(site)/menu/page.tsx  → Category menu + tray + checkout
  /s/[slug]/(site)/custom/page.tsx→ Custom cake enquiry
  /s/[slug]/(site)/order/[code]/page.tsx → Order status + UPI pay
  /s/[slug]/kitchen/...           → Board, prep list, run sheet, enquiries, login
/components
  /site/      Preloader, Header, Hero, OccasionTiles, SignatureCarousel, DealsBand, BoxSizes,
              HowItWorks, AppLinks, SocialStrip, ContactStrip, FinalCta, Footer, PageTransition,
              RotatingBadge
  /menu/      CategoryTabs, ProductCard, ProductSheet, BoxBuilder, SlotGrid, OptionsForm,
              Stepper, TrayPanel, MobileTrayBar, FlyToTray, ToastStack, LeadTimeNote
  /custom/    EnquiryForm, PhotoUpload, BudgetSlider
  /checkout/  CheckoutModal, StepHow, StepWho, StepReview, SuccessView, ProgressLine
  /kitchen/   Sidebar, KpiCards, BoardColumn, OrderCard, EnquiryCard, QuoteForm, PrepList,
              RunSheet, Clock, SimulateButton
  /ui/        Button, Chip, Segmented, Modal, Sheet, Input, Textarea, Badge
/tenants
  /cookie-studio/   config.ts, products.ts, copy.ts
  /kochi-bakehouse/ config.ts, products.ts, copy.ts
/lib
  pricing.ts, lead-time.ts, slots.ts, order-code.ts, whatsapp.ts, upi.ts, format.ts,
  tenant.ts (resolve + theme to CSS vars)
  repo/  ShopRepository + OrderRepository (demo + supabase)
  anim/  gsap + lenis setup, eases, reduced-motion helper
/public/tenants/<slug>/images     product cut-outs, hero photos
/supabase/migrations
```

---

## 5. Product model: four ways to order

Bakeries sell things of every shape and kind, so the box is **one** ordering style, not the whole site. Every product has an `orderStyle`:

| `orderStyle` | For | How the customer orders | Goes to |
| --- | --- | --- | --- |
| `box` | Small, same-size items: cookies, brownies, donuts, cupcakes, macarons, mini pastries | Pick a box size, then fill its slots. Shape doesn't matter: each slot shows the item's photo, so a square brownie fits as well as a round cookie | Tray (as a box) |
| `options` | Cakes and anything with choices: weight, egg/eggless, flavour, message, design | A product sheet with a form; the price updates live | Tray (as a line with options) |
| `simple` | Everyday items: puffs, breads, plum cake, tea cakes, savouries, tins, hampers | "Add" with a − qty + stepper; an optional unit (`pcs`, `pack of 6`, `500 g`) | Tray (as a line) |
| `enquiry` | Custom, wedding, theme and tiered cakes; bulk or office orders | An enquiry form; the shop replies with a quote | Enquiries (not the tray) |

### 5.1 Product fields

```ts
type Product = {
  id: string; name: string; tagline?: string; description: string;
  category: string;            // 'cakes' | 'cookies' | 'pastries' | 'savouries' | 'breads' | 'gifts' ...
  occasions: string[];         // ['birthday','tea-time','gifts','christmas']
  orderStyle: 'box' | 'options' | 'simple' | 'enquiry';
  price?: number;              // rupees; simple & box items (box items' price is ignored when the box size sets the price)
  unit?: string;               // 'pcs', 'pack of 6', '500 g'
  options?: OptionGroup[];     // for 'options' (Section 5.3)
  boxGroup?: string;           // which box this item can go into, e.g. 'cookie-box' | 'brownie-box'
  tags: string[];              // allergens: 'Wheat','Milk','Nuts','Soy'
  eggless: boolean | 'optional';
  veg?: boolean;               // savouries: veg / non-veg marker
  leadHours: number;           // minimum notice (0 = same day)
  dailyLimit?: number;         // max per day (e.g. 10 plum cakes)
  availableDays?: number[];    // 0-6; empty = every open day
  seasonal?: { from: string; to: string; label: string };  // festive window
  shape: 'round' | 'square' | 'tall' | 'wide';  // used by animations (Section 7.4)
  bg: string; image: string;   // cut-out photo (transparent WebP)
  featured?: boolean;          // appears in the signature carousel
  active: boolean;
};
```

### 5.2 Box rules (config)

```ts
boxes: [
  { id: 'cookie-box', name: 'Cookie box', group: 'cookie-box',
    sizes: [{ size: 4, price: 400, note: 'Mon and Tue' }, { size: 6, price: 600 }, { size: 12, price: 1150 }],
    slotShape: 'circle' },
  { id: 'brownie-box', name: 'Brownie box', group: 'brownie-box',
    sizes: [{ size: 4, price: 450 }, { size: 9, price: 950 }], slotShape: 'square' },
]
```

A shop can have zero, one or several box types. If it has none, the box sections and the box builder are hidden.

### 5.3 Option groups (for `options` products)

```ts
type OptionGroup =
  | { id: string; label: string; type: 'single'; required: boolean;
      choices: { id: string; label: string; priceDelta: number }[] }   // e.g. weight 0.5 kg / 1 kg / 1.5 kg
  | { id: string; label: string; type: 'toggle'; priceDelta: number }  // e.g. eggless +₹50
  | { id: string; label: string; type: 'text'; maxLength: number }     // e.g. message on cake (30)
  | { id: string; label: string; type: 'photo'; required: boolean };   // e.g. reference design
```

The price is the base price plus the deltas, recomputed on the server.

### 5.4 The tray

- One **tray** per shop visit holds everything: boxes, option lines and simple lines.
- The tray panel shows the items as small cut-out photos sitting on a **bakery tray illustration** (a rounded rectangle with a paper liner), grouped by type, with a list below.
- **Lead time:** the earliest pickup or delivery date = today + the **largest** `leadHours` in the tray, respecting `availableDays`, `dailyLimit`, `seasonal` windows and closed days. The tray shows a `LeadTimeNote`: "Earliest: Friday, because the truffle cake needs 2 days."
- **Minimum order** for delivery (from config), shown as a progress hint: "Add ₹150 more for delivery."

---

## 6. Design system

### 6.1 Theme tokens (from each shop's config, exposed as CSS variables)

The defaults are the cookie-shop look from the reference. Every shop overrides them.

| Token | Default | Used for |
| --- | --- | --- |
| `--c-primary` | `#F2C4DC` candy pink | Hero, highlights, CTAs on dark |
| `--c-ink` | `#4A2C22` chocolate brown | Text, dark panels, buttons |
| `--c-cream` | `#FBF6F1` | Page background, cards |
| `--c-butter` | `#F3E3B5` | Alternate section and card tint |
| `--c-accent` | `#B4507F` | Second headline line, links, small labels |
| `--c-success` | `#3E8E5E` | "Hand over", live dot |
| Per-product `bg` | from products | Signature carousel background tween, card tints |

Also ship **3 theme presets** in `/lib/themes.ts` so a new shop can start from one: *Candy* (pink/brown, as above), *Heritage* (cream/maroon/gold for old bakeries), *Fresh* (white/sage/terracotta for cafés).

### 6.2 Type

- **Logo / wordmark:** the shop's SVG logo, or a display face from the allowed list (e.g. *Gluten*, *Cherry Bomb One*, *Fraunces*).
- **Headings:** heavy, tight grotesk (default *Bricolage Grotesque 800*, letter-spacing −0.03em). Sizes use `clamp()`: hero `clamp(48px, 9vw, 140px)`.
- **Body / UI:** *Outfit* 400/500/600 by default.
- **Small labels:** uppercase, 11–12 px, tracking +0.12em.

### 6.3 Shape and depth

- Radii: cards 20 px, modals 28 px, pills fully round, product tiles 16 px.
- Warm soft shadows, e.g. `0 20px 40px -20px rgb(74 44 34 / .35)`. Floating cut-outs get a separate blurred ellipse shadow.
- Selected states: a 1.5 px ink outline plus `translateY(-2px)`.

### 6.4 Motion tokens

- Eases: `expo.out` for reveals, `power3.inOut` for transitions, `back.out(1.6)` for pops.
- Durations: micro 0.2 s, standard 0.5 s, hero 0.9–1.2 s.
- Text reveal: lines in `overflow:hidden` wrappers, `yPercent:110 → 0`, staggered 0.08 s.
- **Reduced motion:** skip the preloader animation, turn off pinning and horizontal scroll (stack instead), and use fades only.

---

## 7. Storefront: section by section

Sections are switched on and off per shop in `config.sections` (array order = page order). Default order: `preloader, hero, occasions, signatures, deals, boxes, howItWorks, appLinks, social, contact, finalCta`.

### 7.1 Preloader (first visit per session only)

- A full-screen `--c-primary` background with corner labels: shop name (top-left), "KOCHI | IN" (top-right) and a status line (bottom-right) that changes: "preheating the oven" → "taking a bite" → "fresh out" (from copy).
- **Counter** bottom-left, 0 → 100. Each digit is a vertical 0–9 strip in an `overflow:hidden` box, rolling like a car's mileage counter. Tie it to real loading (`document.fonts.ready` + preloaded hero images), with a minimum of 1.8 s and a maximum of 4 s.
- **Logo mark:** the shop's logo inside a circle (or its own shape). Bite marks are SVG `<mask>` circles that scale in at 30%, 55% and 80%. Set `preloader.bites: false` for shops whose logo shouldn't be bitten (e.g. heritage bakeries); they use a simple fill-up instead.
- **Crumbs:** 6–10 small dots per bite with a random burst, gravity fall, rotation and fade; removed after.
- **Exit:** an ink panel wipes over (`clipPath inset`) and slides away to reveal the hero.
- `sessionStorage.preloaderSeen = 1`.

### 7.2 Header

- A floating pill bar: fixed, 12 px from the top, max-width 1200 px, cream, soft shadow, 64 px tall.
- **Left:** nav (Menu, Occasions, Custom cakes, Contact). **Centre:** logo. **Right:** a **"Your tray" dark pill** with a count badge that pops when it changes.
- **Mobile:** logo, tray pill and a ☰ button; a full-screen menu sheet with staggered links.
- It hides on scroll down and returns on scroll up.

### 7.3 Hero

- A two-line headline from copy, with line 2 in `--c-accent`. Then the subline and the primary CTA **"Pre-order now →"** (a dark pill with an arrow circle that grows and rotates −45° on hover). A secondary text link: "Custom cake? Tell us your idea".
- Below: a large white **ellipse "plate"** bleeding off the bottom, holding 2–3 cut-out hero photos (e.g. a cake, a box of treats, a stack of puffs: the shop's best sellers, whatever their shape).
- A **rotating badge** (SVG `<textPath>`: "BAKED TO ORDER · KOCHI · SINCE 1998 ·") with the monogram in the middle, spinning over 18 s.
- **Entry:** lines reveal, the CTA fades up, the plate scales 0.9 → 1, and the photos rise with a stagger. **Scroll:** the headline moves up in parallax under the header; the photos scale 1 → 1.06.

### 7.4 Occasion tiles (new; the main way in for multi-product shops)

- A heading ("What's the occasion?") and 4–6 large tiles from `config.occasions`: **Birthday**, **Tea-time**, **Gift boxes**, **Office orders**, **Christmas** (seasonal) and **Custom cake**.
- Each tile has a tint, a cut-out photo and a label. On hover, the photo lifts and rotates 3°; the label arrow slides.
- Clicking opens `/menu?occasion=birthday` (the menu filtered by that occasion) with the page transition. "Custom cake" opens `/custom`.
- Seasonal tiles show only inside their date window and get a small "Pre-orders open" ribbon.
- **Scroll-in:** tiles rise in a stagger from `y:80`.

### 7.5 Signature carousel (the reference's "one scroll each", now for any product)

- A small label "SIGNATURES"; a full-screen pinned section with one slide per `featured` product (4–8 slides, any category).
- **Per slide (desktop):** the name very large on the left (2 lines); the counter "01 /06" bottom-left with rolling digits; the cut-out photo centre-right with an ellipse shadow; bottom-right a tagline, a 2-line description, the price or "from ₹650", and a button that depends on the order style ("Add to tray", "Choose options", "Add to a box" or "Enquire"); a vertical dot indicator on the far right.
- **Slide change** (scroll-driven, snapping per slide):
  - The background tweens to the next product's `bg`.
  - **Photo motion depends on `shape`.** `round` items **roll** out left and in from the right (`x ±110vw`, `rotation ∓200`, so it reads like a wheel). Other shapes **slide and tilt** (`x ±110vw`, `rotation ±8`, slight `y` arc) so cakes and loaves don't spin unnaturally.
  - The name lines leave upward and the new ones rise in (masked); the text crossfades; the counter rolls; the dot moves.
- **Mechanics:** pin for `N × 100vh`; ScrollTrigger `snap: 1/(N-1)`; one master timeline with a label per slide; throttle fast wheel flicks to one slide per gesture.
- **Mobile:** no pinning. Each product is its own full-height block with a gentle slide-in.

### 7.6 Deals band

A dark rounded panel overlapping the section above by about 80 px, with the rotating badge on its corner. **Left:** a big statement from config (e.g. "Birthday cakes from **₹650**, any day."). **Right:** 3 rows from `config.deals` (e.g. weekday offers, pickup or delivery, "Rather WhatsApp?"). The rows fade up in a stagger.

### 7.7 Box sizes (only if the shop has `box` products)

For each box type, show the sizes as columns: a giant numeral behind a cut-out photo with a prop, the name, the price line and a note. On scroll-in, the numerals slide and the photos rise and rotate into place. Clicking one opens `/menu?box=cookie-box&size=6`.

### 7.8 How it works (pinned horizontal scroll)

- Dark section. **Left (sticky):** a label, a headline ("From a tap on your phone to a box at your door.") and a short paragraph.
- **Right:** a horizontal track of 4 tall tinted cards, each with a number, a mini animation, a title and a sentence:
  1. **Pick your treats:** cut-outs of mixed items (a cake slice, a cookie, a puff) drop onto a small tray.
  2. **It lands on the kitchen board:** a paper receipt with a zig-zag bottom edge, plus a rotated "NEW" stamp that thumps in.
  3. **Made on the day you pick:** day chips; the selection ring slides to one.
  4. **Packed by hand, picked up or delivered:** a closed box with a seal sticker stamping on.
- Pin with ScrollTrigger (`scrub:1`); animate the track `x`. Card mini-animations use `containerAnimation`.
- **Mobile:** stacked cards, each animating on its own trigger.

### 7.9 App links strip (new)

A slim strip: "Craving something right now? We're on **Swiggy** and **Zomato** for quick delivery. Planning ahead? Pre-order here." It shows app buttons from `config.appLinks` (hidden if empty). This tells customers which channel to use for what.

### 7.10 Social strip, contact, final CTA, footer

- **Social:** curated post images (from content) in a slow infinite marquee; the handle as the heading.
- **Contact:** butter section with 3 columns from config (WhatsApp, Instagram, where to find us).
- **Final CTA:** a giant "Hungry yet?" (copy is configurable), a CTA, and a cut-out pile of mixed products overlapping the footer edge with a few crumbs dropping.
- **Footer (ink):**
  - links
  - about text, **FSSAI licence number**, address, hours and Google rating
  - a **giant wordmark** clipped at the bottom
  - a small "Made with {PLATFORM}" credit linking to the platform page (can be turned off on paid plans)

### 7.11 Page transition ("the box folds shut")

This plays on internal navigation between home, menu and custom.

1. On link click, `preventDefault`. Mount a fixed overlay.
2. Two kraft-brown flaps (each 50 vw, cardboard gradient + noise, 2 thumb-notch tabs on the top edge) start open (`rotateY ∓100deg`, `transform-origin` at their outer edges, parent `perspective:1600px`).
3. The flaps close in 0.55 s (`power3.inOut`). A **seal sticker** (shop monogram, dashed ring) stamps onto the seam (`scale 1.4 → 1`, `rotate -20 → 0`, 2 px shake).
4. While closed: `router.push(href)`; wait until the new route renders (at least 250 ms).
5. Open: the sticker splits in two (one half clipped to each flap), the flaps swing open and the overlay unmounts.

Config `transition: 'box' | 'fade'` lets a shop choose; reduced motion always uses the 200 ms fade.

---

## 8. `/menu`: browse and fill the tray

### 8.1 Page top

A tinted hero with "Pre-order" (huge), one line of instruction, two floating cut-outs of mixed products that bob gently, and a small info row: "Orders need 1–3 days' notice · Pick up at Kakkanad or delivery across Kochi".

### 8.2 Layout

Desktop: products left, tray right.

**Top of the product area:**

- **Category tabs** (sticky under the header): All · Cakes · Cookies · Pastries · Savouries · Breads · Gifts (from config). The active tab has an ink pill that slides between tabs (Flip). On mobile, the tabs scroll sideways.
- **Occasion chips** row: Birthday · Tea-time · Gifts… (a filter on top of the category).
- **Quick filters:** Eggless · Veg · Same day.
- Changing a filter animates the grid with GSAP Flip: cards that leave scale out, new ones fade in, the rest glide to their places.

**Product grid:** 3 columns desktop / 2 tablet / list rows on mobile.

**Right: `TrayPanel`** (sticky, 340 px, ink background) containing:

- the tray illustration with small cut-outs of everything added, arranged on it
- a list grouped by type: boxes (expandable to show their contents), cakes (with options summary), simple items (with steppers)
- the `LeadTimeNote` and the minimum-order hint
- the total and a "Check out" primary button (disabled while any box is unfinished, with a "Your cookie box needs 2 more" note)

### 8.3 `ProductCard` (adapts to `orderStyle`)

- **Common:** an image tile (product `bg` tint; the cut-out is centred and `object-fit: contain` so any shape works), a count badge top-right when the item is in the tray, the name, a 2-line description, chips (allergens, **Egg / Eggless**, **Veg / Non-veg** for savouries, the lead time if over 24 h, e.g. "2 days' notice"), and a price ("₹90", "from ₹650", or "Quote").
- **Footer action by style:**
  - `simple` → "Add", which becomes a `− 1 +` stepper. Unit shown ("pack of 6").
  - `options` → "Choose" (opens the `ProductSheet`).
  - `box` → "Add to box". If no box of that type is open, it opens the `BoxBuilder` with this item preselected.
  - `enquiry` → "Enquire" (goes to `/custom?product=id`).
- Items that are sold out for the chosen day or out of season are faded, labelled "Sold out for Fri" or "Back at Christmas".

### 8.4 `ProductSheet` (for `options` products)

A bottom sheet on mobile and a side sheet on desktop. It has a large photo, the name, the description, and the option groups rendered from config: weight choice pills with prices, an Egg/Eggless toggle, a "Message on cake" field (with a live preview written on a cake-top illustration), a design photo upload (Supabase Storage; a local preview in demo), and a quantity. A sticky footer shows the live price and "Add to tray".

### 8.5 `BoxBuilder` (the reference's signature, now one feature)

It opens as a sheet (mobile) or replaces the tray panel content (desktop) and contains:

- the box type name and a size segmented control (number big, price small)
- `SlotGrid`: N empty slots (circles or rounded squares per `slotShape`, dashed, numbered); filled slots show the item's cut-out; tap a filled slot to remove it
- the eligible items (only products with the matching `boxGroup`) as small tiles with "+"
- "x of N" and "Done: add box to tray" (enabled when full)
- "Six of the same" shortcut: long-press or a "Fill with this" button on an item

### 8.6 Fly-to-tray animation (the signature moment)

On any add (simple item, option line, box item):

1. Measure the source image and the target: the next empty box slot, or the tray illustration in the panel (desktop) or the tray pill in the mobile bar.
2. Clone the image into a fixed layer and tween it along an **arc** (MotionPath with one control point above, or `x` with `power2.inOut` and `y` with `power1.in`), scaling down to the target size. Rotation depends on `shape`: round items spin 180–360°; others tilt 10–20° and settle. Duration 0.6–0.75 s.
3. On arrival: the target pops (`back.out`), the count badge bumps and the total updates.
4. A toast appears (a dark pill, stacking; each lives 2.2 s): "Truffle cake 1 kg added." / "Red velvet in. 2 of 6."

Queue rapid taps; never block the UI.

### 8.7 Mobile

The menu uses list rows. There is a **sticky bottom tray bar** (a dark pill): "5 items · ₹1,840", a mini row of thumbnails, and a "Review" button that opens the tray as a full sheet with a Checkout button. The box builder is a full-height sheet with its slot row sticky at the top.

---

## 9. `/custom`: enquiry form (custom, wedding and bulk orders)

- **Intro:** a short heading ("Tell us your cake idea"), a gallery strip of past custom work from content (tap to enlarge), and a "Starting from ₹1,500" note.
- **Form (steps on mobile, one page on desktop):**
  - Occasion (chips: Birthday, Wedding, Baptism / Holy Communion, Engagement, Corporate, Other)
  - Date needed (date picker respecting the custom lead days)
  - Servings or weight (a slider: 10–200 people, or 1–10 kg)
  - Budget range (chips)
  - Flavour preference (from the shop's list)
  - Egg / eggless
  - Design notes
  - **Reference photos** (up to 3, uploaded to Storage)
  - Pickup or delivery area
  - Name and WhatsApp
- **Submit** → creates an **enquiry** (not an order) → a success view: "We'll WhatsApp you a quote within {config.quoteHours} hours", plus a "Message us now on WhatsApp" button with a prefilled summary.
- **Bulk/office orders** use the same form with the occasion "Corporate", plus fields for company name and quantity.

---

## 10. Checkout (3 steps, no account)

A modal over a dimmed, blurred page (full-height sheet on mobile). It has a "Step 1 of 3" label, a big question heading, a progress line filling by thirds, and a close button. Steps slide horizontally.

### Step 1: "When and how?"

- Two toggle cards: **Pick up** ("Free, at {pickup.label}") and **Delivery** ("from ₹40 across Kochi"). Delivery is disabled with the reason shown if the tray is under the minimum.
- If delivery: area chips from `deliveryZones` (each with its fee), an address field and a **landmark** field.
- **Which day:** 7–10 date chips starting from the **earliest allowed date** (Section 5.4). Disabled days show why on hover/tap ("Closed", "Truffle cake sold out", "Needs 2 days").
- **Time window:** slot pills; full slots are disabled ("Full").

### Step 2: "Who is it for?"

First name (required), WhatsApp number (required, +91, 10-digit validation, helper "We confirm your order here"), Instagram (optional), and a note for the kitchen (placeholder: "It's for my mother's 60th…").

### Step 3: "A last look"

A summary card (boxes with contents, option lines with chosen options, simple lines with qty), the method, day and window, the delivery fee and the **Total**. A tinted note: "Payment happens on WhatsApp once {name} and the kitchen have confirmed. Nothing is charged on this site." Primary button **"Send to the kitchen"** (shows "Sending…" with a loader); a back link.

### Success view

- A product photo in a pink circle with dots bursting out and a check badge popping in.
- The order code (`{prefix}-4F88`, no confusing characters) and a thank-you line.
- The receipt.
- **"Confirm on WhatsApp"** (`wa.me` with a full prefilled summary built by `lib/whatsapp.ts`), "Order something else", and in demo mode "See it on the kitchen board".
- Clear the tray; keep the last order code for `/order/[code]`.

---

## 11. Kitchen board (`/kitchen`)

### 11.1 Access

- **Live:** Supabase email OTP. Only emails in `staff` for that shop are allowed. Middleware guards it.
- **Demo:** open, with a "Demo" tag.

### 11.2 Layout (desktop)

**Sidebar (ink)**, containing:

- logo + "Kitchen"
- nav: Board (New count), **Enquiries** (new count), Prep list, Run sheet
- a **"Taking orders"** toggle with a live dot (off = the site shows "Pre-orders paused" and checkout is disabled)
- a **"Sold out today"** quick panel: tap products to mark them sold out for a date
- "+ Simulate an order" and "+ Simulate an enquiry" (demo only)
- "Back to the site"

**Main area:**

- Date, a greeting by time of day, and a live clock.
- **4 KPI cards:** Open orders · Items to prepare · Handed over today · Taken today ₹ (pink).
- **3 columns:** **New** ("Just landed") · **Preparing** ("In the oven") · **Ready** ("Packed and sealed").

### 11.3 OrderCard

- Name, code, "19 min ago" (or a "Just in" tag for 3 minutes).
- The **due date and window** in bold if it's not today ("Fri, 12–2pm").
- A **mixed thumbnail row**: one thumbnail per item (box contents shown individually, cakes as one larger thumb with "1 kg" on it).
- Option details for cakes in small text ("Eggless · 'Happy 60th Amma'"), with a 📎 icon if a design photo is attached (tap to view).
- A method chip (Pick up / area name), the customer's note, the total.
- One action button: "Start preparing →" / "Mark ready →" / "Hand over →" (green). A ⋯ menu: Call, WhatsApp the customer, Cancel (confirm first).
- Columns can be filtered to **Today / Tomorrow / This week**, because pre-orders are often for later days.

### 11.4 Enquiries tab

- Cards: occasion, date needed, servings, budget, the thumbnails of the reference photos, notes and contact.
- Actions:
  - **"Send quote"** opens the `QuoteForm`: price, deposit amount and notes. It saves the quote and opens WhatsApp with a prefilled quote message.
  - **"Convert to order"**: when the customer agrees, this creates an order (status New, with an `options` line built from the enquiry) so it joins the board.
  - **"Decline"**.
- Statuses: New → Quoted → Won / Lost.

### 11.5 Moving cards and realtime

- Status changes use **GSAP Flip** so cards glide between columns, then a toast ("KB-4F88 handed over to Ruby").
- **Live:** Supabase Realtime on `orders` and `enquiries` filtered by `shop_id`. New rows slide in with "Just in", a soft chime (toggle) and a browser notification if allowed.
- **Demo:** `BroadcastChannel` + `storage` events.

### 11.6 Prep list (replaces the reference's "bake list")

- Grouped by category, for the chosen day (Today / Tomorrow / pick a date).
- **Box items and simple items:** one row each with the thumbnail, name, a horizontal bar (count ÷ max, tinted by `bg`) and the count with its unit.
- **Cakes:** listed individually (each is unique): weight, flavour, eggless, the message text and the design photo thumbnail, sorted by due time.
- A print button with a clean print stylesheet.

### 11.7 Run sheet

A timeline by time window for the chosen day, with pickups and deliveries grouped and deliveries sorted by area. "Copy driver list" copies names, areas, addresses, landmarks and phones as plain text.

### 11.8 Mobile kitchen

A top bar with the "Taking orders" pill; tabs Board / Enquiries / Prep / Run sheet; KPIs in a 2×2 grid; columns as a horizontal snap-scroll with sticky column names; a floating Simulate button in demo mode.

---

## 12. Data model (Supabase / Postgres)

```sql
create table shops (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  custom_domain text unique,
  config jsonb not null,            -- identity, theme, rules, copy (validated by Zod on read)
  plan text default 'standard',
  active boolean default true,
  created_at timestamptz default now()
);

create table products (
  id text not null, shop_id uuid references shops on delete cascade,
  name text not null, tagline text, description text,
  category text not null, occasions text[] default '{}',
  order_style text not null check (order_style in ('box','options','simple','enquiry')),
  price_paise int, unit text, options jsonb default '[]'::jsonb, box_group text,
  tags text[] default '{}', eggless text default 'false', veg boolean,
  lead_hours int default 24, daily_limit int, available_days int[], seasonal jsonb,
  shape text default 'round', bg text, image text,
  featured boolean default false, active boolean default true, sort int default 0,
  primary key (shop_id, id)
);

create table sold_out (shop_id uuid references shops, product_id text, day date, primary key (shop_id, product_id, day));

create table orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references shops not null,
  code text not null,
  status text not null default 'new' check (status in ('new','preparing','ready','handed','cancelled')),
  customer_name text not null, whatsapp text not null, instagram text, note text,
  method text not null check (method in ('pickup','delivery')),
  zone text, address text, landmark text,
  fulfil_date date not null, slot_id text not null,
  lines jsonb not null,
  -- [{type:'box', boxId, size, items:[{productId,qty}], price_paise}
  --  {type:'options', productId, choices:{weight:'1kg', eggless:true, message:'...'}, photoUrl, qty, price_paise}
  --  {type:'simple', productId, qty, price_paise}]
  subtotal_paise int not null, delivery_paise int not null default 0, total_paise int not null,
  source text default 'site',       -- 'site' | 'enquiry'
  created_at timestamptz default now(), status_changed_at timestamptz default now(),
  unique (shop_id, code)
);

create table enquiries (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references shops not null,
  status text not null default 'new' check (status in ('new','quoted','won','lost')),
  occasion text, needed_date date, servings int, weight_kg numeric, budget text,
  flavour text, eggless boolean, notes text, photo_urls text[] default '{}',
  method text, zone text, customer_name text not null, whatsapp text not null,
  company text, quantity int,
  quote_paise int, deposit_paise int, quote_note text,
  order_id uuid references orders,
  created_at timestamptz default now()
);

create table shop_settings (shop_id uuid primary key references shops, taking_orders boolean default true, chime boolean default true);
create table staff (shop_id uuid references shops, email text, name text, role text default 'staff', primary key (shop_id, email));
```

- **RLS:**
  - `anon` may `insert` into `orders` and `enquiries` only, and only for an active shop; no select.
  - `anon` may read `shops` (public config fields only, via a view) and active `products`.
  - Staff (authenticated, with email in `staff` for that `shop_id`) may select and update their own shop's orders, enquiries, sold_out and settings. No access across shops.
- **Server actions recompute everything:** prices from products + options + box sizes, the delivery fee from the zone, lead time, slot capacity, daily limits, sold-out days and `taking_orders`. Reject a mismatch with a friendly message.
- Turn on Realtime for `orders` and `enquiries`.
- Store money as **paise integers**; format with `Intl.NumberFormat('en-IN', {style:'currency', currency:'INR', maximumFractionDigits:0})`.
- Storage bucket `uploads/<shop_id>/...` for design and reference photos (5 MB max, images only, resized on upload).

---

## 13. Kochi-specific requirements

- **WhatsApp** is the main confirmation channel; Instagram is optional.
- **UPI:** on `/order/[code]`, once the status is ≥ `preparing` (or an enquiry quote is accepted), show "Pay by UPI". It uses the deep link `upi://pay?pa={upiId}&pn={shopName}&am={amount}&cu=INR&tn={code}`, plus a QR code for desktop. It also supports a **deposit** amount for custom cakes. Razorpay is a later optional phase.
- **Delivery zones** with fees and a minimum order. Example areas: Kakkanad, Edappally, Kaloor, Vyttila, Palarivattom, Panampilly Nagar, Fort Kochi, Aluva. A **landmark** field is always shown.
- **Egg / Eggless** on cakes and sweets; **Veg / Non-veg** on savouries (puffs, rolls); filters for both.
- **Festive collections:** a `seasonal` window per product, festive occasion tiles, its own lead times and daily limits (e.g. plum cake). Defaults include Christmas, Onam, Eid, Vishu and wedding season.
- **Trust:** FSSAI licence number, Google rating (static, from config), address, hours and real kitchen photos.
- **Language:** English by default; optional Malayalam copy (`copy.ml`) for headings and buttons with a footer toggle.
- **Local SEO** per shop: JSON-LD `Bakery` (LocalBusiness) with address, geo, hours, phone, `priceRange` and `sameAs`; per-page metadata; an OG image from the hero. Title pattern: "{Shop} | Cakes and bakes in {area}, Kochi". The platform root gets its own SEO.

---

## 14. Quality, accessibility and performance

- Mobile-first; test at 375, 768, 1024 and 1440 px.
- Lighthouse targets on mobile: Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95.
- Product images: transparent **WebP/AVIF cut-outs**, about 800 px max, via `next/image` with `sizes`. Preload only the hero images.
- Register GSAP plugins once; use `useGSAP` with scope so triggers die on route change; call `ScrollTrigger.refresh()` after fonts and images load.
- Keyboard access everywhere with visible focus; modals and sheets trap focus and close on Esc; toasts use `aria-live="polite"`; animated text keeps its real text in the DOM.
- Contrast at least 4.5:1 for body text in every theme preset (check it automatically in a test).
- No layout shift from fonts.

---

## 15. Build phases (stop after each one and show me)

| Phase | Build | Done when |
| --- | --- | --- |
| 1. Scaffold + multi-shop | Next.js + TS + Tailwind + lint; middleware host → slug; `/tenants` with both example shops; Zod schemas for config and products; theme → CSS variables; theme presets; repository interfaces (demo) | `cookie-studio.localhost:3000` and `kochi-bakehouse.localhost:3000` show differently themed placeholder pages |
| 2. Static storefront | All home sections (7.2–7.10) with final layout and responsive behaviour, switched on/off by config; no fancy animation yet | Both shops look right at all four widths; the cookie shop hides occasions, and the bakery hides nothing |
| 3. Menu + tray | Category tabs, filters, product cards for all 4 order styles, ProductSheet with options, BoxBuilder, TrayPanel, lead-time logic, mobile tray bar, fly-to-tray + toasts | You can fill a tray with a box, a 1 kg eggless cake with a message, and 6 puffs on a phone, and the earliest date is right |
| 4. Checkout + orders | 3-step modal, slots, capacity, daily limits, sold-out days, success view, WhatsApp message, orders saved | An order placed in one shop never appears in the other; totals are correct |
| 5. Custom enquiries | `/custom` form with photo upload (local preview in demo), enquiry success, WhatsApp handoff | An enquiry is stored with its photos |
| 6. Kitchen | Board with day filters, Flip moves, KPIs, Enquiries tab with quote and convert-to-order, prep list, run sheet, taking-orders and sold-out controls, simulate buttons, realtime via BroadcastChannel | An order or enquiry placed in one tab appears live in the kitchen in another |
| 7. Motion pass | Preloader, hero, occasion tiles, signature carousel with shape-aware motion, pinned how-it-works, box-fold transition, crumbs, reduced-motion fallbacks | 60 fps on a mid-range Android; reduced-motion users get a calm version |
| 8. Live mode | Supabase migrations, RLS, server-side pricing, staff auth, Realtime, Storage uploads, `/order/[code]` with UPI and deposit | Works on a deployed URL with a wildcard subdomain and one custom domain |
| 9. Platform page + launch | `{PLATFORM}` marketing page, "Made with" credit, SEO/JSON-LD per shop, OG images, 404, print styles, Lighthouse fixes, `README` | A non-developer can add a third shop by following the README |
| 10. Later (don't build yet) | Kochi directory across shops, shop-owner self-service menu editor, Razorpay, analytics dashboard per shop | Only plan these |

---

## 16. Shop Config (fill this in for each client)

```ts
// /tenants/kochi-bakehouse/config.ts (EXAMPLE VALUES for a fictional full bakery. Replace them all.)
export const config = {
  slug: "kochi-bakehouse",
  name: "Kochi Bakehouse",               // placeholder brand
  monogram: "kb", orderCodePrefix: "KB",
  city: "Kochi", cityCode: "KOCHI | IN", since: 1998,

  themePreset: "candy",                  // 'candy' | 'heritage' | 'fresh'
  theme: { primary: "#F2C4DC", ink: "#4A2C22", cream: "#FBF6F1", butter: "#F3E3B5", accent: "#B4507F", success: "#3E8E5E" },
  fonts: { display: "Bricolage Grotesque", body: "Outfit", logo: "Gluten" },
  preloader: { enabled: true, bites: true },
  transition: "box" as "box" | "fade",

  sections: ["preloader","hero","occasions","signatures","deals","boxes","howItWorks","appLinks","social","contact","finalCta"],

  categories: [
    { id: "cakes", label: "Cakes" }, { id: "cookies", label: "Cookies & brownies" },
    { id: "pastries", label: "Pastries" }, { id: "savouries", label: "Savouries" },
    { id: "breads", label: "Breads" }, { id: "gifts", label: "Gifts & hampers" },
  ],
  occasions: [
    { id: "birthday", label: "Birthday", image: "/tenants/kochi-bakehouse/images/occ-birthday.webp" },
    { id: "tea-time", label: "Tea-time" },
    { id: "gifts", label: "Gift boxes" },
    { id: "office", label: "Office orders" },
    { id: "christmas", label: "Christmas", seasonal: { from: "11-15", to: "12-31" } },
    { id: "custom", label: "Custom cake", href: "/custom" },
  ],

  boxes: [
    { id: "cookie-box", name: "Cookie box", group: "cookie-box", slotShape: "circle",
      sizes: [{ size: 4, price: 400, note: "Mon and Tue" }, { size: 6, price: 600 }, { size: 12, price: 1150 }] },
    { id: "brownie-box", name: "Brownie box", group: "brownie-box", slotShape: "square",
      sizes: [{ size: 4, price: 450 }, { size: 9, price: 950 }] },
  ],
  deals: [
    { title: "Birthday cakes", text: "From ₹650, with your message on top." },
    { title: "Pick up or delivery", text: "Collect in Kakkanad, or we bring it to you." },
    { title: "Rather WhatsApp?", text: "Message us on WhatsApp", href: "wa" },
  ],

  pickup: { label: "Kakkanad", address: "Shop address here", mapsUrl: "" },
  deliveryZones: [
    { id: "kakkanad", name: "Kakkanad", fee: 40 }, { id: "edappally", name: "Edappally", fee: 60 },
    { id: "kaloor", name: "Kaloor", fee: 60 }, { id: "vyttila", name: "Vyttila", fee: 70 },
    { id: "panampilly", name: "Panampilly Nagar", fee: 80 }, { id: "fortkochi", name: "Fort Kochi", fee: 120 },
  ],
  minDeliveryOrder: 500,
  slots: [ { id: "s1", label: "10am – 12pm" }, { id: "s2", label: "12pm – 2pm" },
           { id: "s3", label: "2pm – 4pm" },   { id: "s4", label: "4pm – 7pm" } ],
  maxOrdersPerSlot: 10,
  closedDays: [] as number[],
  sameDayCutoff: "11:00",
  bookingWindowDays: 14,
  customLeadDays: 3, quoteHours: 6,

  appLinks: { swiggy: "", zomato: "" },  // links to the shop's app listings, or leave empty
  whatsapp: "91XXXXXXXXXX", upiId: "shop@upi", instagram: "kochibakehouse",
  phone: "+91 XXXXX XXXXX", hours: "Every day, 9am – 9pm",
  fssai: "FSSAI Lic. No. XXXXXXXXXXXXXX", googleRating: { value: 4.6, count: 820 },
  languages: ["en"] as ("en" | "ml")[],
  madeWithCredit: true,
};
```

```ts
// /tenants/kochi-bakehouse/products.ts (example: one of each order style)
export const products = [
  { id: "truffle-cake", name: "Chocolate truffle", category: "cakes", occasions: ["birthday"],
    orderStyle: "options", price: 650, tags: ["Wheat","Milk"], eggless: "optional", leadHours: 24,
    options: [
      { id: "weight", label: "Weight", type: "single", required: true,
        choices: [{ id: "0.5", label: "0.5 kg", priceDelta: 0 }, { id: "1", label: "1 kg", priceDelta: 600 }, { id: "1.5", label: "1.5 kg", priceDelta: 1150 }] },
      { id: "eggless", label: "Make it eggless", type: "toggle", priceDelta: 50 },
      { id: "message", label: "Message on cake", type: "text", maxLength: 30 },
    ],
    shape: "round", bg: "#E8D3C7", image: "/tenants/kochi-bakehouse/images/truffle.webp", featured: true, active: true },
  { id: "red-velvet-cookie", name: "Red velvet cookie", category: "cookies", occasions: ["gifts","tea-time"],
    orderStyle: "box", boxGroup: "cookie-box", tags: ["Wheat","Milk","Egg"], eggless: false, leadHours: 12,
    shape: "round", bg: "#EBC0C8", image: "/tenants/kochi-bakehouse/images/rv-cookie.webp", active: true },
  { id: "egg-puff", name: "Egg puff", category: "savouries", occasions: ["tea-time","office"],
    orderStyle: "simple", price: 30, unit: "pcs", veg: false, tags: ["Wheat","Egg"], eggless: false, leadHours: 6,
    shape: "wide", bg: "#F1DDB4", image: "/tenants/kochi-bakehouse/images/egg-puff.webp", active: true },
  { id: "plum-cake", name: "Kerala plum cake", category: "gifts", occasions: ["christmas","gifts"],
    orderStyle: "simple", price: 520, unit: "800 g", tags: ["Wheat","Egg","Nuts"], eggless: false, leadHours: 24,
    dailyLimit: 40, seasonal: { from: "11-15", to: "01-05", label: "Christmas" },
    shape: "wide", bg: "#D9B99B", image: "/tenants/kochi-bakehouse/images/plum.webp", featured: true, active: true },
  { id: "wedding-cake", name: "Wedding and tiered cakes", category: "cakes", occasions: ["custom"],
    orderStyle: "enquiry", tags: [], eggless: "optional", leadHours: 168,
    shape: "tall", bg: "#F3E7DD", image: "/tenants/kochi-bakehouse/images/tiered.webp", active: true },
];
```

The `cookie-studio` tenant uses the same shape but only `box` products, one box type, and sections without `occasions`, which recreates the reference reel's cookie-shop site.

---

## 17. Rules for Claude Code

1. **Ask before** adding any package not in Section 2, or changing the stack.
2. **Never invent a shop's real facts** (prices, address, FSSAI number, reviews). Use placeholders and list what's missing at the end of each phase.
3. **No hard-coded copy, colours or shop data in components.** Everything comes from the tenant config, products and copy.
4. **Every query and storage path is scoped by shop.** Add a test that tries to read another shop's orders and must fail.
5. After each phase, run `npm run typecheck`, `npm run lint`, `npm run build` (plus tests once they exist) and fix every error before reporting.
6. Keep components under about 200 lines; shared animation helpers live in `/lib/anim`.
7. Add a `CHANGELOG.md` entry per phase; commit at the end of each phase (only if git is set up).
8. When a design detail is unclear, choose the option that keeps the site fast, readable and easy to re-skin, and note the choice.
9. Until real photos arrive, use neutral placeholder shapes in each product's `bg` colour (matching its `shape`), **not** stock or scraped images.
10. At the end, write `README.md`: "Add a new shop: 1. Copy a tenant folder 2. Edit config.ts 3. Edit products.ts 4. Add images 5. Add the domain 6. Deploy", plus the animation knobs a designer might tweak.
