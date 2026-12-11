# DESIGN.md — the platform's own pages

Covers the platform pages bakers see (landing page first; sign-up, login and the design gallery
can follow). Each **shop** has its own look from `lib/themes.ts` (10 designs) and is not covered
here. The name is a placeholder until it is final: always use `BRAND_NAME` / `brandDomain()` from
`lib/brand.ts`, never type the name.

## Direction: baked crust, caramel and mint

Sanzo Wada's *A Dictionary of Color Combinations*, No. 263 (Burnt Sienna, Pinkish Cinnamon,
Turquoise Green, Slate), chosen in the Dec 2026 UX audit: it reads as a cake crust, caramel and mint
icing rather than a startup kit. Flat colour, no offset shadows, no gradients. Every platform page
(landing, sign-up, login, designs, legal) shares this look through `app/(platform)/layout.tsx`.

## Colour (Tailwind names from `app/globals.css`)

| Token | Value | Role | Contrast |
| --- | --- | --- | --- |
| `sign` | #34454C Slate | All text, headings, the focus ring | 9.3:1 on paper |
| `paper` | #FBF6EF | Page background | — |
| `sienna` | #AE5224 Burnt Sienna | Main buttons and links only | white on it 5.2:1 |
| `cinnamon` | #EEB480 Pinkish Cinnamon | Warm cards, featured plan, final call, hero card | sign on it 5.5:1 |
| `mint` | #B5DECC Turquoise Green | Calm sections, chat bubbles | sign on it 6.8:1 |
| `steel` | #5E6B70 | Secondary text, on paper or white only (3.8:1 on mint: never there) | 5.1:1 on paper |
| `halwa` | #B3261E | Errors and "lost order" tags only | 6.1:1 on paper |

Rules: never Sienna text on Cinnamon (2.9:1). Cinnamon and Mint are backgrounds with Slate text,
never white. Sign-up, login and the designs page use the shop tokens (`ink`, `cream`, `accent`…),
which `[data-platform]` points at this same palette.

## Type

- **Display:** Baloo Chettan 2 (`font-heading`), weight 800. Rounded signboard letters made
  for Malayalam and English. Hero and final call biggest; section headings one step down.
- **Body:** Noto Sans Malayalam (`font-sans`), 400/600, 17px on phones, 18px on wide screens,
  line height 1.55, lines under 68 characters.
- Both are stored in `app/(platform)/fonts/` (English and Malayalam file for each) and loaded with
  `next/font/local`, so a build never depends on Google Fonts. Only these two load on platform pages. Shop faces (root layout) never preload; the design jars
  switch to their own faces only when the shelf is near the screen.
- No all-caps labels over headings, no single accented word in a headline.

## Spacing and layout

- 4px base. Section padding 72px on phones, 112px on wide screens. Content width 1120px.
- Left-aligned text. Wide visuals beside text on desktop; stacked in reading order on phones.

## Shape and depth

- Radius: 12px (small chips), 24px (cards and frames), pill buttons.
- No shadows. Borders: 2px `sign` on the hero card, featured plan and final call; 1px `sign/15` elsewhere.

## Components

- **Main button** (`btn-main`): sienna pill, white text, 48px tall, presses in slightly.
  Focus everywhere: 2px Slate outline with a 2px gap.
- **Quiet button** (`btn-quiet`): same pill and height, 2px sign border, white fill. Use only these
  two; the featured price plan gets the main one, the others the quiet one.
- **Links:** sign text, sienna underline, 2px offset.
- **WhatsApp contact:** header, after the FAQ, footer. Reads NEXT_PUBLIC_SUPPORT_WHATSAPP; shows a
  marked placeholder until it is set.
- **Phone frame:** 24px radius, 6px sign bezel, screenshots from the real app.
- **FAQ:** native `<details>`; works without JavaScript.

## Imagery and icons

- Real screenshots of the app only, taken at 3x (regenerate with `npx tsx scripts/landing-shots.ts`,
  which seeds a busy sample week from `scripts/sample-week.ts`); small built-in
  illustrations for steps. No stock photos, no emoji.
- Icons: lucide-react, 1.75 stroke.

## Motion (shared system, `lib/motion.ts` + `app/globals.css`)

- One orchestrated moment: the hero card. Both chat bubbles show at once, then the order page,
  the new order and the kitchen-board note arrive (about 3s); it can be replayed.
- Everything else answers the visitor: button presses, design jars bounce in their own design's
  feel, gentle scroll fade-ins (`.reveal`), screenshots fade in as they load.
- Reduce motion: the hero shows its final frame; nothing moves.
