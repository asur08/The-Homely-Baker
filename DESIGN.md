# DESIGN.md — the platform's own pages

Covers the platform pages bakers see (landing page first; sign-up, login and the design gallery
can follow). Each **shop** has its own look from `lib/themes.ts` (10 designs) and is not covered
here. The name is a placeholder until it is final: always use `BRAND_NAME` / `brandDomain()` from
`lib/brand.ts`, never type the name.

## Direction: the Kerala bakery shelf

Glass jars in a row, banana-chip yellow and halwa red, hand-painted signboard lettering. Local,
cheerful and printed-looking: flat colour, hard offset shadows, no gradients or soft grey shadows.
Chosen from the brief and the app's own designs (no outside design library was consulted).

## Colour (Tailwind names from `app/globals.css`)

| Token | Value | Role | Contrast |
| --- | --- | --- | --- |
| `sign` | #1C1B3B | All text, dark panels, borders, the offset shadow | 16.5:1 on white |
| `paper` | #FFFFFF | Page background | — |
| `chip` | #FFD447 | Big highlight grounds (hero panel, final call). Never text | sign on it 11.6:1 |
| `glass` | #E4F1EC | Quiet panels and screenshot frames | sign on it 14.3:1 |
| `cardamom` | #0E6B4E | Main buttons and links | white on it 6.5:1 |
| `halwa` | #C7253E | The single accent: new-order dot, chime, crossed-out mistakes | white on it 5.6:1 |
| `steel` | #5E6178 | Secondary text | 6.1:1 on white |

One primary (cardamom), one accent (halwa). No dark mode.

## Type

- **Display:** Bricolage Grotesque (`font-heading`), weight 800, tight tracking (-0.02em), set big
  like a shop signboard. Headings only.
- **Body:** Outfit (`font-sans`), 17px on phones, 18px on wide screens, line height 1.55, lines
  under 70 characters.
- Scale: 14 / 17 / 20 / 26 / 34 / 46 / 64 / 76 px. Weights 400, 600, 800.
- No all-caps labels over headings, no single accented word in a headline.

## Spacing and layout

- 4px base. Section padding 72px on phones, 112px on wide screens. Content width 1120px.
- Left-aligned text. Wide visuals beside text on desktop; stacked in reading order on phones.

## Shape and depth

- Radius: 12px (small chips), 24px (cards and frames), pill buttons.
- One shadow: a hard offset `4px 4px 0 sign` (stickers: main button, hero panel, highlighted plan).
- Borders: 2px `sign` on stickers, 1px `sign/15` elsewhere.

## Components

- **Main button** (`.btn-sticker` + `bg-cardamom text-white`): pill, 2px sign border, offset
  shadow; pressing pushes it into its shadow. Focus: 3px chip outline with sign offset ring.
- **Quiet button:** pill, 2px sign border, white fill.
- **Links:** sign text, cardamom underline, 2px offset.
- **Phone frame:** 24px radius, 6px sign bezel, screenshots from the real app.
- **FAQ:** native `<details>`; works without JavaScript.

## Imagery and icons

- Real screenshots of the app only (regenerate with `scripts/landing-shots.cjs`); small built-in
  illustrations for steps. No stock photos, no emoji.
- Icons: lucide-react, 1.75 stroke.

## Motion (shared system, `lib/motion.ts` + `app/globals.css`)

- One orchestrated moment: the hero chat plays once (about 5s) and can be replayed.
- Everything else answers the visitor: button presses, design jars bounce in their own design's
  feel, gentle scroll fade-ins (`.reveal`), screenshots fade in as they load.
- Reduce motion: the hero shows its final frame; nothing moves.
