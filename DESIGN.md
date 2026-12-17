# DESIGN.md — the platform's own pages

Covers the platform pages bakers and customers see (`/explore`, `/themes`, `/signup`, `/login`, legal). The landing page (`/`) has its own look, "the order book", described at the end under "Landing page"; the other platform pages use the warm look described there. Each **shop** uses its own curated preset from `lib/themes.ts` (12 designs). The brand name lives exclusively in `lib/brand.ts` (`BRAND_NAME`, `brandDomain()`).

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

## Landing page: the order book

The landing page (`app/(platform)/page.tsx`, components in `components/orderbook/`, styles in `app/(platform)/order-book.css`, all under `[data-book]`) is a home baker's carbon-copy order book, made online. Plan and reasons: `docs/superpowers/specs/2026-12-17-order-book-landing.md`.

- **Colour** (`--ob-*` in `order-book.css`): ballpoint blue `#1F3C88` owns the top bar, hero and closing band (white text 10.2:1, pale blue `#C9D6FF` for secondary text 7.1:1); the middle bands follow the book's pages: original white `#FFFFFF` slips on cool paper `#F4F6FB`, duplicate pink `#F6D4D2` and triplicate yellow `#F2E27D`. Ink `#101A33`, muted `#43506E` (8:1). Numbering-machine red `#C21F32` only for slip numbers and "New"; green `#1F6B47` for ticks and "Ready". No violet, no gradients.
- **Type:** Bricolage Grotesque 800 for printed headings (`.ob-display`, `.ob-h2`), Manrope for reading text and buttons, Caveat in ballpoint blue for handwritten slip entries (`.ob-hand`), tabular numbers in red for slip numbers (`.ob-num`). No small labels above headings.
- **Shape:** slips are white paper with 6px corners, ruled rows (`.ob-rule-row`) and a punched binding edge (`.ob-slip-punched`); the hero slip has its pink and yellow copies stacked behind it, offset, never tilted. One button (`.ob-btn`): 10px corners, solid blue, yellow on the blue bands.
- **Hero:** h1 "The order book for home bakers.", one line on what happens, the "Claim my link" box (a plain GET form to `/signup?shop=…`; sign-up fills in the name and link), the free-launch line. The slip on the right prints the typed shop name live, and its handwriting writes itself in on load.
- **Proof:** the real order page as a phone screenshot (`public/landing/order-sheet.png`, taken from the demo shop), the kitchen board drawn as live HTML, and the twelve shop designs drawn from `lib/themes.ts` in their own colours and faces.
- **Motion:** the hero enters once on load; the one scroll moment is "Five messages in": chat lines are struck through and the slip's lines tick as the section comes into view. Buttons step up on hover and press on click; cards lift 2px. With reduced motion everything shows its finished state.

## Other platform pages: warm, rounded and friendly

Find a baker, designs, sign up, log in, report a problem, terms and privacy use this warm look through `WarmPage` and `app/(platform)/warm.css` (the landing page used it until 17 Dec 2026). Shop pages and the kitchen keep each baker's own design.

- **Colour** (`bk-*` tokens in `app/globals.css`): cream `#FFF8EF` ground, chocolate ink `#3B2218` (13.9:1), cocoa body copy `#5A3A2E` (9.6:1), terracotta action `#B5462E` (5.4:1 with white), and frosting bands in blush `#FDE7EC`, butter `#FFF1C9` and mint `#DFF0E7`. Small coloured labels use a dark ink of their own tint (all above 6:1). Pink, honey, sky, cherry and pistachio are for drawings only, never for text.
- **Type:** soft Fraunces (`font-bake`, with the `SOFT` and `WONK` axes on, `.bk-soft`) for headings, rounded Nunito (`font-cosy`) for reading and buttons, and Caveat (`font-hand`) for the small handwritten labels above section titles. Use a label only when it adds something the title doesn't already say ("sound familiar?", "pricing"); never one that repeats the title. The "o" in the wordmark and the headline is a cake with a slice lifting out (`components/landing/CakeSlice.tsx`); screen readers still hear the letter.
- **Shape:** pill buttons, 26–48px card corners and wavy edges between bands (`Wave`). The `2.5px` chocolate outline with a solid `0 5–6px 0` ledge is kept for the things that should pop (buttons, chat bubbles, drawn phones, price boxes, the new-order note); other cards and pills sit on a soft warm shadow with no outline, so the page doesn't feel boxed in. The hero's "Start free" (`.bk-big`) is a size up from every other button.
- **Space:** sections breathe at `py-24`–`py-28`, body copy runs at `1.7` line height.
- `.btn-main` and `.btn-quiet` keep their names on the landing page, so the rest of the code and tests stay the same; `[data-landing]` restyles them as round, friendly buttons.
