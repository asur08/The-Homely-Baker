# Hero Cake Story Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the giant "Baked." word and the hero chat phone with a drawn chocolate cake that gets made as the visitor scrolls, beside an order ticket whose five beads light up in step.

**Architecture:** An inline SVG scene in the existing cel-shaded style, split into named parts. Its default render is the finished still (no JS, reduced motion, short screens). When motion is allowed, one GSAP timeline scrubbed by ScrollTrigger plays the parts from bowl to box, and a pure `beadsLit(progress)` function drives the ticket. Laptops hold the hero with CSS `sticky`; phones play it as the scene crosses the screen.

**Tech Stack:** Next.js 15 / React 19, Tailwind v4, GSAP 3 + ScrollTrigger via `lib/anim/gsap.ts` (already synced with Lenis), Vitest + Testing Library (jsdom), Playwright for browser checks.

**Spec:** `docs/superpowers/specs/2026-12-28-hero-cake-story-design.md`

## Global Constraints

- Drawn style only: chocolate outline `var(--color-bk-ink)` stroke 3 on silhouettes, flat cel shading, white shine, soft ground shadow, no faces, no photos, no AI frames (DESIGN.md "Drawings").
- New scene adds no more than about 25 KB compressed to the page; no image downloads.
- Animate only `transform`, `opacity` and clip/scale reveals; no animated blur or filter.
- Pin with CSS `position: sticky`, never GSAP `pin`.
- Motion only when `(prefers-reduced-motion: no-preference) and (min-height: 600px)`; otherwise the finished still with all five beads lit.
- Ticket copy: "Chocolate truffle cake", "1 kg", "Happy Birthday Ammu", advance `formatInr(65000)` (₹650), bead labels from `ORDER_STEPS` in `components/kitchen/OrderSteps.tsx` (New, Confirmed, Baking, Ready, Handed over).
- Laptop scroll room: about 1.6 extra screens; phones never pin; scrub `0.6`.
- Wrappers that clip use `.bk-clip` (`overflow: clip`), never `overflow-hidden` (it breaks sticky and scroll timelines).
- No GitHub Actions runs till 1 Jan 2027: verify locally, push the branch for a Vercel preview only, no PR or merge until Anand says OK.

## Review Focus

- Reload or back-navigation lands mid-hero (browser restores scroll): the scene must show the state for that scroll spot, not the bowl. Pinned in Task 5, check 3.
- Rotating a tablet or resizing across 1024px: the laptop (sticky) and phone (no pin) timelines must swap cleanly with no stuck half-states. Built with `gsap.matchMedia` in Task 3; pinned in Task 5, check 4.
- Turning reduced motion on while the page is open: everything snaps to the finished still. Task 3 test `shows the finished still when motion is not allowed`; Task 5, check 5.
- Short laptop screens (1366×768, 1280×650): "Start free" stays on the first screen; below 600px tall nothing pins. Task 5, check 2.
- Narrow phones (360px): no sideways scroll from the new scene or the floating bakes. Task 5, check 1.

---

### Task 1: Story timing and the order ticket

**Files:**
- Create: `components/landing/cake-story/steps.ts`
- Create: `components/landing/cake-story/OrderTicket.tsx`
- Test: `tests/cake-story.test.tsx`

**Interfaces:**
- Produces: `CHAPTERS: readonly { name: 'pour' | 'bake' | 'ganache' | 'toppings' | 'box'; from: number; to: number }[]` with exact ranges `pour 0–0.2, bake 0.2–0.45, ganache 0.45–0.7, toppings 0.7–0.9, box 0.9–1`.
- Produces: `BEAD_AT = [0, 0.12, 0.3, 0.6, 0.95] as const` and `beadsLit(progress: number): 1 | 2 | 3 | 4 | 5` (count of `BEAD_AT` entries ≤ progress, progress clamped to 0–1).
- Produces: `OrderTicket({ lit }: { lit: 1 | 2 | 3 | 4 | 5 }): JSX.Element`, root has `data-testid="cake-ticket"` and `data-lit={lit}`; each bead `data-bead` with `data-on` when index < lit.

- [ ] **Step 1: Write the failing tests**

```tsx
describe('cake story timing', () => {
  it('lights one more bead at each order step', () => {
    expect([0, 0.11, 0.12, 0.3, 0.59, 0.6, 0.94, 0.95, 1].map(beadsLit)).toEqual([1, 1, 2, 3, 3, 4, 4, 5, 5]);
  });
  it('clamps progress outside 0 to 1', () => {
    expect(beadsLit(-0.5)).toBe(1);
    expect(beadsLit(3)).toBe(5);
  });
  it('splits the scroll into five back-to-back chapters', () => {
    expect(CHAPTERS.map((c) => [c.name, c.from, c.to])).toEqual([
      ['pour', 0, 0.2], ['bake', 0.2, 0.45], ['ganache', 0.45, 0.7], ['toppings', 0.7, 0.9], ['box', 0.9, 1],
    ]);
  });
});

describe('order ticket', () => {
  it('shows the cake order and the kitchen board step names', () => {
    render(<OrderTicket lit={3} />);
    const t = screen.getByTestId('cake-ticket');
    for (const s of ['Chocolate truffle cake', '1 kg', 'Happy Birthday Ammu', formatInr(65000), 'New', 'Confirmed', 'Baking', 'Ready', 'Handed over'])
      expect(t.textContent).toContain(s);
    expect(t.querySelectorAll('[data-bead][data-on]')).toHaveLength(3);
  });
});
```

- [ ] **Step 2: Run** `npx vitest run tests/cake-story.test.tsx` — Expected: FAIL, modules not found.
- [ ] **Step 3: Implement** `steps.ts` and `OrderTicket.tsx`. Ticket looks like the hero's old "new order" card (white, 2.5px ink outline, ledge shadow, Caveat "new order" label); beads are the kitchen's piping line (honey when done, current one a size up in terracotta). Import labels from `ORDER_STEPS`; don't copy them.
- [ ] **Step 4: Run** the same command — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Cake story: timing and order ticket"` (with the session's attribution lines).

### Task 2: The cake drawings

**Files:**
- Create: `components/landing/cake-story/CakeArt.tsx`
- Test: `tests/cake-story.test.tsx` (add)

**Interfaces:**
- Produces: `CakeArt(): JSX.Element`, one `<svg viewBox="0 0 400 420" aria-hidden="true">` whose parts are `<g data-part="…">` with names exactly `bowl, whisk, batter-stream, tin, oven, oven-glow, sponge, stand, jug, ganache, drips, toppings, topper, box, ribbon, burst`. Default render = the finished picture (cake with ganache and toppings on its stand inside an open box with the ribbon beside it); parts not in the finished picture (bowl, whisk, batter-stream, tin, oven, oven-glow, jug, burst) render with `opacity="0"`.

- [ ] **Step 1: Write the failing test** `it('draws every part the story moves')`: render `<CakeArt />`, expect the list of `data-part` values to equal the 16 names above in that order, and the bowl/whisk/oven/jug parts to have `opacity="0"`.
- [ ] **Step 2: Run** `npx vitest run tests/cake-story.test.tsx -t "draws every part"` — Expected: FAIL.
- [ ] **Step 3: Draw** `CakeArt.tsx` in the style of `components/landing/Bakes.tsx` (reuse its `INK`/stroke width, three-quarter views). Chocolate truffle sponge, dark ganache with drips, strawberries, one cherry, curls, sprinkles, a "Happy Birthday Ammu" topper card. Each part's `transform-origin` set via `style={{ transformBox: 'fill-box', transformOrigin: … }}` where it will tip, rise or drop.
- [ ] **Step 4: Run** the test — Expected: PASS. Screenshot the still at 2× (Task 5's script, `--only still`) and compare against `Bakes.tsx` drawings side by side before moving on.
- [ ] **Step 5: Commit** `"Cake story: drawn scene"`.

### Task 3: Scroll-driven scene

**Files:**
- Create: `components/landing/cake-story/CakeStory.tsx` (`'use client'`)
- Modify: `app/globals.css` (idle whisk loop and flour puff, inside the existing `prefers-reduced-motion: no-preference` block)
- Test: `tests/cake-story.test.tsx` (add)

**Interfaces:**
- Consumes: `CakeArt`, `OrderTicket`, `beadsLit`, `CHAPTERS`; `ensureGsapRegistered, gsap, ScrollTrigger, useGSAP` from `lib/anim/gsap.ts`.
- Produces: `CakeStory({ trackRef }: { trackRef: RefObject<HTMLElement | null> }): JSX.Element` — `trackRef` is the hero's tall sticky track on laptops; root is `<figure role="img" aria-label="A chocolate truffle cake being made while its order moves from new to handed over">`.

- [ ] **Step 1: Write the failing tests**
  - `shows the finished still when motion is not allowed`: in jsdom (no `matchMedia`), render with a ref; ticket `data-lit="5"`; figure has the aria-label above.
  - `never pins with GSAP`: `readFileSync('components/landing/cake-story/CakeStory.tsx')` does not match `/\bpin\s*:/`.
- [ ] **Step 2: Run** `npx vitest run tests/cake-story.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement.** State `lit` starts at 5. Inside `useGSAP`, `gsap.matchMedia()` with two conditions, both also requiring `(prefers-reduced-motion: no-preference) and (min-height: 600px)`:
  - `(min-width: 1024px)`: ScrollTrigger on `trackRef.current`, `start: 'top top'`, `end: 'bottom bottom'`, `scrub: 0.6`.
  - `(max-width: 1023px)`: ScrollTrigger on the figure, `start: 'top 66%'`, `end: 'center 33%'`, `scrub: 0.6`.
  Each builds one timeline of total duration 1 with labels at `CHAPTERS[i].from`: first `gsap.set` the parts to the bowl state (bowl and whisk shown; everything else hidden or tucked), then per chapter the moves in the spec's table. `onUpdate: (self) => setLit(beadsLit(self.progress))` (set only when the value changes). The matchMedia context's revert restores the finished still and `setLit(5)`.
  Idle loop: `.bk-whisk-stir` (whisk circles, 1.6s) and `.bk-flour-puff` (every ~5s) in CSS, applied only while progress is 0 and the figure is on screen in a visible tab (a `data-idle` attribute set from `onUpdate` plus an IntersectionObserver and `visibilitychange`, the same rule as `useInViewTicker`).
- [ ] **Step 4: Run** the tests plus `npx vitest run tests/landing.test.tsx -t "reduced-motion"` — Expected: PASS (the existing check that every movement sits behind the reduced-motion preference must still pass).
- [ ] **Step 5: Commit** `"Cake story: plays as you scroll"`.

### Task 4: Put it in the hero

**Files:**
- Modify: `components/landing/Hero.tsx`, `components/landing/HeroStage.tsx` (float places), `app/(platform)/page.tsx`, `app/globals.css`, `DESIGN.md`, `tests/landing.test.tsx`
- Delete: `components/landing/BigWord.tsx`, `components/landing/HeroChat.tsx`, and the `.bk-bigword*`, `.bk-letter*`, `.bk-cherry-dot`, `bk-sink`, `bk-plop` CSS

**Interfaces:**
- Consumes: `CakeStory({ trackRef })`.

- [ ] **Step 1: Update the tests first.** Replace `shows the hero as a chat about one order…` with `shows the hero as a cake being made beside its order`: `screen.getByRole('img', { name: /cake being made/ })` contains "Happy Birthday Ammu" and "Handed over"; no element matches `.bk-bigword`; `Hero.tsx` source does not contain `HeroChat` or `BigWord`; `Hero.tsx` source contains `lg:sticky`. Keep the "Fresh from home ovens," line test as is.
- [ ] **Step 2: Run** `npx vitest run tests/landing.test.tsx` — Expected: the new test FAILS, the rest pass.
- [ ] **Step 3: Implement.** Hero becomes an outer track `lg:h-[calc(100svh+160svh)]` (only when tall enough: use a `@media (min-height: 600px)` class) with an inner `lg:sticky lg:top-0 lg:h-svh` holding today's two columns; `CakeStory` replaces `HeroChat` inside `HeroStage`. Restore the hero's previous paddings (before BigWord). Re-place the five floating bakes so none covers the bowl, the oven or the ticket. Remove BigWord and its CSS. DESIGN.md: replace the "Bold colour, big type" giant-word sentences and the hero chat-phone line with the cake story (what plays, the bead tie-in, sticky on laptops, no pin on phones, still picture rules).
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run lint -- --max-warnings=0` — Expected: all pass.
- [ ] **Step 5: Commit** `"Hero: cake story replaces the chat phone and the giant word"`.

### Task 5: Check it in a real browser and share a preview

**Files:**
- Create (throwaway, not committed): `/tmp/cake/check.cjs` Playwright script against `next dev` on port 3100 in demo mode.

- [ ] **Check 1 — sizes:** at 1440×900, 1366×768, 1280×650, 390×844, 360×740: `document.documentElement.scrollWidth === innerWidth`, and "Start free" (`.bk-big`) is inside the first screen. 360px may still show the older header overflow noted on 28 Dec; record it, don't count it against this work.
- [ ] **Check 2 — story:** at 1440×900 with motion, scroll to 0%, 25%, 50%, 80%, 100% of the hero track; ticket `data-lit` reads 1, 2, 3, 4, 5 respectively (±1 step at the edges); screenshot each. Same on 390×844 using the figure's own range. At 1280×650 → motion; at 1024×560 → no pin, `data-lit="5"`.
- [ ] **Check 3 — reload mid-hero:** scroll to 50% of the track, reload; after load the ticket shows 3 or 4 beads, not 1.
- [ ] **Check 4 — resize across 1024px:** load at 1440 wide, scroll halfway, resize to 800 wide and back; no console errors, ticket and scene agree.
- [ ] **Check 5 — reduced motion:** `reducedMotion: 'reduce'` → finished still, `data-lit="5"`, no running animations (`document.getAnimations().length === 0` for the figure's parts).
- [ ] **Check 6 — cheap phone feel:** 390×844 with CDP `Emulation.setCPUThrottlingRate { rate: 4 }`, scroll through the hero over 3 seconds while recording frame times with `requestAnimationFrame`; no frame longer than 50 ms after the first second.
- [ ] **Check 7 — size budget:** `npm run build` and compare the `/` first-load JS against `main`; growth ≤ 25 KB.
- [ ] **Step 8:** Record phone and desktop scroll videos and first-screen screenshots into `/mnt/project-files/hero-cake-story/`.
- [ ] **Step 9:** Push `claude/project-thread-wlj8bu` (CI only runs on PRs and `main`, so no Actions run), get the Vercel preview share link, send it with the videos to Anand. No PR, no merge until he says OK.
