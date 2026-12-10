# Stage B2: Ten shop designs

Owner's ask (2026-12-10): replace the single playful look with 10 premium designs a baker can choose, mixing formal, semi-formal and playful styles. Goes before Stage C.

## Approach

A design is more than colours. Each one sets:

- six colour tokens (same names as today: primary, ink, cream, butter, accent, success), all passing 4.5:1 for ink on cream/butter/primary, accent on cream and success on cream;
- a display typeface and a body typeface (next/font, `preload: false` so a page only downloads its own fonts);
- a fixed display weight for single-weight faces, so headings never use faux bold;
- corner shapes (card, tile, modal, button) and a shadow.

The storefront already reads CSS variables, so the designs plug in at `app/s/[slug]/layout.tsx`. Buttons written as `rounded-full` follow the design's button shape through one scoped CSS rule.

| id | Name | Mood | Display / body | Idea |
|---|---|---|---|---|
| heritage | Heritage | formal | Cormorant Garamond / Jost | oxblood and gold on ivory, an old Fort Kochi patisserie |
| ganache | Ganache | formal | Gloock / Jost | dark chocolate page, gold accents |
| atelier | Atelier | formal | Bodoni Moda / Jost | porcelain and navy, near-square corners |
| spice | Spice Route | formal | Rozha One / Manrope | peacock teal, saffron, Malabar spice trade |
| fresh | Garden | semi-formal | Fraunces / Outfit | sage and forest green, beetroot accent |
| coastal | Backwater | semi-formal | DM Serif Display / Manrope | lagoon blue, sand, coral |
| kaapi | Kaapi | semi-formal | Young Serif / Manrope | filter-coffee browns, brass-green accent |
| candy | Candy | playful | Gluten / Outfit | pink and plum (today's look) |
| pistachio | Pistachio | playful | Fredoka / Outfit | pistachio green, raspberry, aubergine ink |
| sunday | Sunday | playful | Bricolage Grotesque / Outfit | butter yellow, cobalt, hard offset shadow |

Existing ids (candy, heritage, fresh) keep working, so no stored shop changes.

## Tasks

1. `lib/themes.ts`: `THEME_DESIGNS`, `themeStyle(design)`, `THEME_IDS`; types and schema widen; contrast tests over all ten.
2. Fonts in `app/layout.tsx`; `app/s/[slug]/layout.tsx` applies the design; scoped CSS for button shape and display weight.
3. Gallery at `/themes` (grouped by mood, each card a small live storefront) and "Try on the demo shop" (`/themes/try/<id>` sets a `preview_theme` cookie, demo mode only, with a banner to go back).
4. Theme picker in sign-up (review step) and in kitchen Settings.
5. Screenshots of all ten, gate, report.
