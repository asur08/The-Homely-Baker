# DESIGN.md — the platform's own pages

Covers the platform pages bakers and customers see (landing page, `/explore`, `/themes`, `/signup`, `/login`, legal). Each **shop** uses its own curated preset from `lib/themes.ts` (12 designs). The brand name lives exclusively in `lib/brand.ts` (`BRAND_NAME`, `brandDomain()`).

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
