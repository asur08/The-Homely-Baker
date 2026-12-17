# DESIGN.md — the platform's own pages

Covers the platform pages bakers and customers see (`/explore`, `/themes`, `/signup`, `/login`, legal). The landing page (`/`) has its own warm look, described at the end under "Landing page". Each **shop** uses its own curated preset from `lib/themes.ts` (12 designs). The brand name lives exclusively in `lib/brand.ts` (`BRAND_NAME`, `brandDomain()`).

## Direction: Ecru, Espresso & Burnished Brass

Inspired by editorial culinary ateliers (Tartine, Poilâne, Aesop, Monocle): warm ecru linen paper paired with crisp ivory cards, deep espresso charcoal contrast bands, burnished terracotta-oxblood actions, and `1px` champagne-brass/ink hairline rules. No cartoon sticker borders, no pastel block fills, no neon gradients, and no stock photography.

## Colour (Tailwind tokens in `app/globals.css`)

| Token | Value | Role | Contrast |
| --- | --- | --- | --- |
| `paper` | `#F6F2EA` | Warm ecru linen page background | — |
| `ivory` | `#FCFBF8` | Crisp resting card & ledger surface | — |
| `sandstone` | `#EDE6D8` | Warm tonal section ground | `14.5:1` with `sign` |
| `espresso` | `#161210` | Deep roasted charcoal contrast band | `15.8:1` with `bone` |
| `bone` | `#F5EFE6` | Light text on espresso contrast bands | `15.8:1` on `espresso` |
| `sign` | `#181310` | Primary espresso-charcoal ink & focus ring | `16.3:1` on `paper` |
| `steel` | `#5E544C` | Warm umber secondary copy | `6.2:1` on `paper` |
| `sienna` | `#7D3222` | Disciplined burnt terracotta-oxblood CTA & links | `7.4:1` white-on-fill |
| `brass` | `#B68D54` | Decorative hairline rules & edition markers only | — |
| `olive` | `#2D5A3F` | Verified / available status text | `7.2:1` on `paper` |
| `halwa` | `#9B2226` | Errors and lost-order badges only | `6.8:1` on `paper` |

## Typography

- **Display & Headings:** `Cormorant Garamond` (`font-heading`), weights 400–700 with true *italics* for expressive phrase emphasis. Negative tracking (`-0.025em`) and tight leading (`0.98–1.08`) at display scale.
- **Body & UI:** `Plus Jakarta Sans` (`font-sans`), 400/500/600, `16px–17px` leading `1.58`, comfortable measure under 65 characters.
- **Tabular Data:** `JetBrains Mono` (`font-mono`), `tabular-nums` for INR figures, IST pickup windows, order codes, and edition kickers.

## Shape, Depth & Motion

- Architectural radii: `4px`–`6px` buttons and inputs, `8px`–`12px` cards, pill chips strictly for small status indicators.
- Surfaces separate via `1px` hairline borders (`sign/12`) and tonal contrast rather than heavy drop shadows.
- **Transitions (`/emil-design-eng` + `/apple-design`):** Custom `--ease-out` (`cubic-bezier(0.23, 1, 0.32, 1)`), instant `:active { transform: scale(0.97) }` press feedback, sliding sheen on primary buttons, hairline rule draws, `clip-path` page/tab transitions, and `1:1` swipeable mobile bottom sheets (`SwipeSheet`).
- Reduced motion (`prefers-reduced-motion: reduce`) disables transforms/drags and preserves quick `120ms` opacity/color fades.

## Landing page: warm, rounded and friendly

The landing page (`app/(platform)/page.tsx`, everything under `[data-landing]`) is the one place that leaves the editorial look above. Baking is about happy, casual memories, so the page is round and cheerful rather than formal: frosting colours, wavy band edges, chunky outlines with a small "ledge" shadow, and little drawn bakes. The other platform pages keep the editorial look for now.

- **Colour** (`bk-*` tokens in `app/globals.css`): cream `#FFF8EF` ground, chocolate ink `#3B2218` (13.9:1), cocoa body copy `#5A3A2E` (9.6:1), terracotta action `#B5462E` (5.4:1 with white), and frosting bands in blush `#FDE7EC`, butter `#FFF1C9` and mint `#DFF0E7`. Small coloured labels use a dark ink of their own tint (all above 6:1). Pink, honey, sky, cherry and pistachio are for drawings only, never for text.
- **Type:** soft Fraunces (`font-bake`, with the `SOFT` and `WONK` axes on, `.bk-soft`) for headings, rounded Nunito (`font-cosy`) for reading and buttons, and Caveat (`font-hand`) for the small handwritten labels above section titles. Use a label only when it adds something the title doesn't already say ("sound familiar?", "pricing"); never one that repeats the title. The "o" in the wordmark and the headline is a cake with a slice lifting out (`components/landing/CakeSlice.tsx`); screen readers still hear the letter.
- **Shape:** pill buttons, 26–48px card corners and wavy edges between bands (`Wave`). The `2.5px` chocolate outline with a solid `0 5–6px 0` ledge is kept for the things that should pop (buttons, chat bubbles, drawn phones, price boxes, the new-order note); other cards and pills sit on a soft warm shadow with no outline, so the page doesn't feel boxed in. The hero's "Start free" (`.bk-big`) is a size up from every other button.
- **Space:** sections breathe at `py-24`–`py-28`, body copy runs at `1.7` line height.
- **Hero:** the headline sits on two deliberate lines ("Fresh from home ovens," then "into one link"), balanced on phones. On the right is a drawn phone (`HeroChat`) with a customer and baker going back and forth about one cake in a generic green chat app, never WhatsApp's logo or exact look. The baker's pains show as small pills mid-chat (price asked again, date mix-up, message buried), and the same order then lands as one neat order card from the shop link. Messages pop in one by one (`.bk-msg`, `.bk-order`); with reduced motion they are simply shown. On phones the chat sits below the headline.
- **Drawings:** no faces on anything in the hero. Only the cupcake mascots and the cake on the drawn order page (`MiniCake`) smile. No photos. Draw like a seasoned illustrator, not a child: three-quarter views, flat cel shading (a darker tone on the shadow side, a white shine on the lit side), and a soft shadow on the ground. Detail lines inside a shape use a darker tone of its own colour; the chocolate outline is for silhouettes.
- **Other platform pages** (find a baker, designs, sign up, log in, report a problem, terms, privacy) use the same warm look through `WarmPage` and `app/(platform)/warm.css`: a coloured header band with a wave, soft white cards, pill chips and buttons. Shop pages keep each baker's own design; the kitchen has the warm look too (see "Kitchen" below).
- **Glow:** the hero drawing sits on a soft peach-to-blush gradient with a fine sugar grain (`.bk-glow`), not a flat circle.
- **Motion:** the page and its sections slide in as they load and scroll into view (cards in a row arrive one after another, `.bk-stagger`), sprinkles drift down behind the first screen, and the wavy edges swell into place. Buttons hop and tilt a little on hover (pointer devices only). Pressing a button adds no extra animation. With reduced motion turned on, nothing moves and the sprinkles are hidden. Five more touches (Dec 2026): the headline words rise in one by one on load (CSS only, `.bk-word`); a line draws through the three "How it works" steps as you scroll and each step lights up when the line reaches it (`StepRail`, vertical on phones, across on desktop, never pins the page); FAQ answers glide open (`.bk-faq-panel`, closed answers are `inert`); the header folds into a floating pill once you scroll past the top (`.bk-nav`, `data-folded`); and the twelve shop designs sit in a swipeable row (`DesignSlider`, Smooothy loaded only after the page opens, a plain scroll strip without JS) that follows the macaron tray. With reduced motion each piece shows its finished state.
- **Richer landing (17 Dec 2026, owner asked for more images, animation and moving parts):** six more drawn bakes in the same cel-shaded style (`Bakes.tsx`: doughnut, macaron, croissant, cookie, cake slice, brownie; no faces). They float and bob around the hero phone and drift a few pixels with the mouse (`HeroStage`, pointer devices only), and ride a slow ribbon of "what home bakers sell" on the chocolate band (`ProofStrip`, pauses on hover). The chat section is a scroll story (`ChatLosses`): it stays on screen for three screens of scrolling while the three mix-ups get their labels, crumple into the shop link, and one order card comes out ticking off each detail, then a "confirmed!" stamp and a sprinkle burst. It pins with CSS `position: sticky`, never GSAP pinning, and only plays with motion allowed on a screen at least 600px tall; otherwise it is a still picture of the end (mix-ups crossed out beside the finished order). The order-page phone plays an order through (weight, price, flavour, the message typed in, a free date, sent) and the kitchen-board phone gets a new order with a ding every few seconds while the others move along (`Phones.tsx`, `useInViewTicker`: only while on screen and the tab is visible). The closing card holds a claim-your-link box (`ClaimLink`, GET form to `/signup?shop=`, which prefills the shop name). Wheel scrolling is smoothed with Lenis (`SmoothScrollProvider`, off with reduced motion). The header's hidden links no longer set `inline-flex` in their base class: that beat `hidden` and pushed phones into a sideways scroll.
- `.btn-main` and `.btn-quiet` keep their names on the landing page, so the rest of the code and tests stay the same; `[data-landing]` restyles them as round, friendly buttons.

## Kitchen: the baker's dashboard in the same warm look

The kitchen (`/s/<shop>/kitchen`, everything inside `[data-kitchen]`) used to wear each shop's own design. Since 17 Dec 2026 it wears the landing page's warm look instead, so every baker gets the same friendly back room whatever design their shop has. One stylesheet, `app/s/[slug]/kitchen/kitchen.css`, swaps the shop design tokens (`--c-cream`, `--c-ink`, radii, fonts) for warm ones, so all eleven tabs follow without their own copy of the colours.

- **Colour:** peach-cream page ground `#FBF1E4`, near-white cards `#FFFDF9`, chocolate ink `#3B2218`, terracotta main buttons `#B5462E`, honey `#F6D58E` for whatever is selected, pine `#1F5A3E` for paid and good news. Frosting tints (blush, butter, mint, peach) fill the number tiles and status pills, each with a dark ink of its own hue for its text.
- **Type:** soft Fraunces for titles, names and big numbers; Nunito for everything else; Caveat only for the small handwritten notes ("your kitchen", the menu group names, "try it out").
- **Frame:** a chocolate sidebar on desktop with frosting scallops down its edge, a smiling cupcake by the shop name, the Today / Business / Shop menu and a sliding "Taking orders" switch. On phones a chocolate header with a scalloped edge holds the name and the same switch (it says "Open" to fit), and the three groups sit on a honey pill that slides between them.
- **Today tabs:** a warm hello ("Good morning" by the hour in Kochi) with the day in three pills (orders to confirm, bakes due today, cake requests to price) beside a little shelf of drawn bakes bobbing on a peach glow, then the four number tiles.
- **Order cards:** a ticket with the customer, date and total on top; five beads on a piping line (New, Confirmed, Baking, Ready, Handed over) that fill as the baker moves the order along; one big terracotta next-step button and WhatsApp beside it.
- **Motion that tells the baker something:** a new order made while the kitchen is open drops in at the top, rings its bell and glows honey for a moment; the step line fills; a handed-over order gets a burst of sprinkles; numbers count up; each tab slides up softly as it opens. The drawn bakes in the hello, the sidebar cupcake and empty boxes bob gently. With reduced motion nothing moves.
- **Empty boxes** show a drawn bake above a line that says what will appear there.

