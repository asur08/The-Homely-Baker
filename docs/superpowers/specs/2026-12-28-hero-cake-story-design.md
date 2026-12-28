# Hero cake story: a cake gets made as you scroll — design

Date: 28 Dec 2026 · Asked for by Anand (owner) · Status: approach and placement approved in the project thread; this write-up waits for Anand's OK before any building.

## Intent and why

Anand liked the bold colour blocks from the 28 Dec landing work but not the giant "Baked." word behind the hero, and wants it gone. In its place he wants a moving picture beside the headline: on load, dough being mixed in a bowl; as the visitor scrolls, it plays forward — poured into a tin, baked, ganache poured on top, toppings added.

Claude's push-back, which Anand accepted: bakers don't need to be shown how to bake; they need to see the order hassle disappear. So every baking step is tied to an order step on a small order ticket beside the cake. Its five beads are the same five steps the kitchen board uses (`components/kitchen/OrderSteps.tsx`: New, Confirmed, Baking, Ready, Handed over). The animation entertains and explains the product at the same time.

## What the visitor sees

```
 ┌───────────────────────────── first screen (laptop) ─────────────────────────────┐
 │  Fresh from h🍰me ovens,                     ( bowl, whisk stirring )             │
 │  into one link  ~~~~~                         \_____/                             │
 │  Customers pick a date...               ┌ new order ──────────────┐              │
 │  [Start free →] (See a sample order)    │ Chocolate truffle cake  │              │
 │  Free for every baker...                │ 1 kg · "Happy Birthday" │              │
 │                                         │ ●──○──○──○──○           │              │
 │                                         └─────────────────────────┘              │
 └──────────────────────────────────────────────────────────────────────────────────┘
```

| Scroll | The cake | The ticket |
|---|---|---|
| Page opens (no scroll) | A bowl of chocolate batter, the whisk stirring on a gentle loop. A pinch of flour puffs now and then. | **New order** lit, "Chocolate truffle cake · 1 kg · Happy Birthday Ammu". |
| 0–20% | The bowl tips and a ribbon of batter pours into a round tin. | **Confirmed** lights; a small "advance ₹650 paid by UPI" tick pops. |
| 20–45% | The tin slides into a little drawn oven; the window glows, the cake rises, a timer dings. | **Baking**. |
| 45–70% | The sponge comes out and sits on a stand; ganache pours from a jug and drips down the sides. | **Ready**. |
| 70–90% | Strawberries, a cherry, chocolate curls and sprinkles drop onto the top, the "Happy Birthday Ammu" topper slides in. | — |
| 90–100% | A cake box closes round it with a ribbon; a sprinkle burst. | **Handed over** with a small celebration. |

Scrolling back plays it backwards. The little drawn bakes that float around the hero today keep floating around the new scene.

## Decided

- **Placement (Anand, option 1):** the cake story takes the chat phone's place on the right of the hero. The chat phone (`HeroChat`) leaves the hero; the chat mix-up story still lives lower down in "Chats are lovely for chatting" (`ChatLosses`).
- **Remove the giant "Baked." word** (`BigWord` and its CSS). Keep the colour-block bands (pink, brick, pistachio) and the drifting sprinkles (`Drift`).
- **Style:** drawn, in the same cel-shaded cartoon style as `components/landing/Bakes.tsx` (chocolate outline, flat shading, white shine, soft ground shadow, no faces). No photos, no AI video frames, no fake 3D.
- **Motion engine:** GSAP with ScrollTrigger, already in the app (`lib/anim/gsap.ts`) and already synced with the Lenis smooth scroll (`SmoothScrollProvider`). No Remotion or HyperFrames: those make video files, not scroll-driven pictures (Anand agreed).

## Goals

- The cake scene is the first thing people see on a laptop, and right under the buttons on a phone.
- The story always ends: a visitor who scrolls through the hero sees the boxed cake and "Handed over".
- Feels as lively as the rest of the page (owner loves lots of motion).

## Non-goals

- No new sections, no copy changes to the headline, paragraph or buttons.
- No sound.
- No change to the kitchen, shop pages or other platform pages.

## Anti-goals (fails even if it "works")

- Looks fake or like a TV ad.
- Janky or slow on a cheap Android phone, or eats mobile data.
- Holds people on the first screen so long they think the page is stuck.
- Hides the "Start free" button or pushes it off the first screen.

## Constraints

- Above the fold, so it must paint instantly: inline SVG, no image downloads. Budget: the new scene adds no more than about 25 KB to the page (compressed).
- Animate only movement, size, turning and fading (`transform`, `opacity`), plus simple clip/scale reveals; no animated blurs or filters.
- Pin with CSS `position: sticky`, never GSAP pinning (GSAP pinning caused the old desktop sideways-scroll bug; see `bakery-app-build` notes and `ChatLosses`).
- Reduced motion, no JavaScript, or a screen under 600px tall: show one still picture of the finished cake in its open box with all five beads lit. Nothing moves.
- Off-screen or hidden tab: the idle whisk loop stops (same rule as `Phones.tsx`, `useInViewTicker`).
- `Asia/Kolkata`, paise and tenant rules don't apply (no data); the ₹650 advance uses `formatInr()` like `HeroChat` does today.
- Owner rule till 1 Jan 2027: no GitHub Actions runs. Pushing the branch only builds a Vercel preview (CI runs on pull requests and `main` only); no PR until Anand says so.

## Approaches considered

1. **Drawn SVG scene, scrubbed by GSAP ScrollTrigger (chosen).** Tiny, sharp at any size, matches the page's drawings, easy to keep the ticket in sync, works on cheap phones. Cost: the drawing work is real (about 12–15 drawn parts).
2. **A frame-by-frame image sequence (from a filmed or AI-made video) painted on a canvas as you scroll.** Most realistic, but 3–10 MB of frames on mobile data, clashes with the cartoon drawings, and AI baking footage tends to look fake. Rejected.
3. **A ready-made animation file (Lottie or Rive).** Smooth, but needs an animation app and a new player library, and is harder for us to keep in the page's exact style or change later. Rejected.

## How the scroll works (Claude's calls, Anand can change)

- **Laptops and tablets (≥1024px wide, ≥600px tall):** the hero gets about 1.6 extra screens of scroll room. The whole hero (headline, buttons and scene) stays put with `sticky` while the scene plays, then the page carries on to the chocolate band. The "Start free" button stays on screen the whole time.
- **Phones:** no pinning. The scene sits under the buttons (where the chat phone is today) and plays as it travels up the screen: starting when its top reaches the lower third of the screen, finishing when its middle passes the top third. Pinning a hero on a phone feels like being stuck.
- **Scrub feel:** smoothed by about half a second (`scrub: 0.6`), so a flick of the thumb doesn't make it stutter.
- The idle loop on load (whisk stirring, flour puff) is a small CSS animation, so it plays even before GSAP is ready.

## Accessibility

- The scene is one picture to screen readers: `role="img"` with a label like "A chocolate truffle cake being made while its order moves from new to handed over". Ticket words stay inside it as real text so tests can check them.
- Headline and buttons are unchanged and keep their order.

## Left to the builder

- The exact drawings and timings inside each step.
- Splitting the scene into parts (bowl, tin, oven, stand, jug, toppings, box, ticket).
- How the existing floating bakes are placed around the new scene.

## Done means

- Matches the table above on a laptop (1440×900, 1366×768) and a phone (390×844, 360×740): no sideways scroll, "Start free" visible on the first screen.
- Reduced motion shows the finished still; nothing moves.
- Page stays smooth on a throttled mid-range phone profile (no long frames while scrolling).
- Tests, type check and lint pass locally; a Vercel preview link plus phone and desktop videos go to Anand. Not merged until he says OK.
