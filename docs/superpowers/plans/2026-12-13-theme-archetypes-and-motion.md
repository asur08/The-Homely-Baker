# Theme Archetypes, Playful Motion & Gift-Box Celebration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 12 subtle color-swap themes with 7 radically distinct Theme Archetypes, restore lively theme-matched motion physics and scroll/page transitions, and add a "Packed & Ribbon-Wrapped Gift Box" checkout celebration.

**Architecture:** Consolidate `ThemePresetName` in `lib/types.ts`, `lib/schemas.ts`, and `lib/themes.ts` to 7 canonical archetypes (`maison`, `velvet`, `malabar`, `verbena`, `roastery`, `sunday`, `candy`) with `normalizeThemePreset()` backward compatibility for all legacy IDs. Expose structural chrome (`data-chrome`, `--border-card`, `--shadow-card`, `--shadow-btn`) through `themeStyle()` so `Header.tsx`, `ProductCard.tsx`, `ThemeSample.tsx`, and `app/globals.css` render genuinely distinct shapes, borders, shadows, and hover/press physics. Restore energetic `MOTION_FEELS`, mount a cross-browser `ScrollRevealObserver` for platform pages, tighten `PageTransition.tsx` timing, and build `OrderGiftAnimation.tsx` inside `SuccessView.tsx`.

**Tech Stack:** Next.js 15 App Router, TypeScript (strict), Tailwind CSS v4, GSAP, Zod, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-13-theme-archetypes-and-motion-design.md`

---

### Task 1: Seven Distinct Theme Archetypes, Legacy Aliases & Fonts

**Files:**
- Modify: `lib/types.ts`
- Modify: `lib/schemas.ts`
- Modify: `lib/themes.ts`
- Modify: `app/layout.tsx`
- Modify: `tenants/candy-demo/config.ts`
- Modify: `tests/shop-designs.test.ts`
- Modify: `tests/error-check-fixes.test.tsx`

- [ ] **Step 1: Update `tests/shop-designs.test.ts` and `tests/error-check-fixes.test.tsx` for the 7 Theme Archetypes (RED)**

Write failing assertions in `tests/shop-designs.test.ts`:
- `THEME_IDS` has length 7 across `formal` (3: `maison`, `velvet`, `malabar`), `semi-formal` (2: `verbena`, `roastery`), and `playful` (2: `sunday`, `candy`).
- Every archetype passes `>= 4.5:1` WCAG contrast on `cream`, `butter`, `primary`, `accent`, and `success`.
- Every archetype has a unique `displayFont`, `name`, and `chrome`.
- `themeStyle()` emits `--border-card`, `--shadow-card`, and `--shadow-btn` alongside `--c-*`, `--font-*`, and `--radius-*`.
- `normalizeThemePreset()` maps legacy IDs (`porcelain -> maison`, `saffron -> malabar`, `rosewater -> candy`, `butter -> sunday`, `terracotta -> roastery`, `monsoon -> verbena`, `orchard -> verbena`, `matcha -> verbena`, `fresh -> verbena`, `heritage -> maison`, `ganache -> velvet`) and `ShopConfigSchema` accepts both canonical and legacy preset IDs while rejecting `'nope'`.

In `tests/error-check-fixes.test.tsx`:
- Confirm `THEME_IDS.filter((id) => isDarkDesign(THEME_DESIGNS[id]))` equals `['velvet']`.

- [ ] **Step 2: Run the updated tests to confirm RED**

Run: `npx vitest run tests/shop-designs.test.ts tests/error-check-fixes.test.tsx`
Expected: FAIL (currently 12 presets, missing `chrome`, `--border-card`, `normalizeThemePreset`).

- [ ] **Step 3: Implement the 7 Theme Archetypes across `lib/types.ts`, `lib/schemas.ts`, `lib/themes.ts`, `app/layout.tsx`, and `tenants/candy-demo/config.ts` (GREEN)**

- In `lib/types.ts`: define `ThemePresetName = 'maison' | 'velvet' | 'malabar' | 'verbena' | 'roastery' | 'sunday' | 'candy'` and `ThemeChrome = 'editorial' | 'nocturne' | 'heritage' | 'botanical' | 'craft' | 'poster' | 'candy'`.
- In `lib/schemas.ts`: define `LEGACY_THEME_MAP`, `normalizeThemePreset()`, and `ThemePresetSchema = z.preprocess((v) => typeof v === 'string' ? normalizeThemePreset(v) ?? v : v, z.enum([...]))`.
- In `app/layout.tsx`: restore `Fredoka` (`--font-fredoka`) and `Gluten` (`--font-gluten`) alongside the fonts used by the 7 archetypes (`Cormorant_Garamond`, `Gloock`, `Rozha_One`, `Fraunces`, `Young_Serif`, `Bricolage_Grotesque`, `Jost`, `Plus_Jakarta_Sans`, `DM_Sans`, `Outfit`).
- In `lib/themes.ts`: define the 7 `THEME_DESIGNS` (`maison`, `velvet`, `malabar`, `verbena`, `roastery`, `sunday`, `candy`) with `chrome`, `borderWidth`, `headerVariant`, `buttonShadow`, distinct backgrounds, radii (`9999` pills for `candy`, `2–4px` for `maison`/`velvet`, `14px` for `verbena`, `8px` for `roastery`/`sunday`), and verified contrast tokens; update `designFor()`, `themeStyle()`, and `THEME_PRESETS`.
- In `tenants/candy-demo/config.ts`: switch `themePreset` to `'candy'`.

- [ ] **Step 4: Run tests to verify GREEN and commit Task 1**

Run: `npx vitest run tests/shop-designs.test.ts tests/error-check-fixes.test.tsx tests/themes-and-schema.test.ts`
Expected: PASS on all tests.
Commit: `git add lib/types.ts lib/schemas.ts lib/themes.ts app/layout.tsx tenants/candy-demo/config.ts tests/shop-designs.test.ts tests/error-check-fixes.test.tsx && git commit -m "feat: replace 12 subtle presets with 7 distinct theme archetypes"`

---

### Task 2: Restored Motion Feels, Storefront Chrome & Button Physics

**Files:**
- Modify: `lib/motion.ts`
- Modify: `app/globals.css`
- Modify: `app/s/[slug]/layout.tsx`
- Modify: `components/site/Header.tsx`
- Modify: `components/menu/ProductCard.tsx`
- Modify: `components/site/Hero.tsx`
- Modify: `components/themes/ThemeSample.tsx`
- Modify: `tests/motion.test.tsx`

- [ ] **Step 1: Update `tests/motion.test.tsx` for restored mood physics and chrome vars (RED)**

Write failing assertions in `tests/motion.test.tsx`:
- `MOTION_FEELS.playful.press` is `0.93` and `popScale` is `1.2`, with `popEase` overshoot `>= 1.6`.
- `themeStyle(THEME_DESIGNS.candy)['--motion-press']` is `'0.93'`, `themeStyle(THEME_DESIGNS.sunday)['--border-card']` is `'2px'`, and `themeStyle(THEME_DESIGNS.roastery)['--border-card']` is `'0px'`.
- `ThemePicker` tests use `'verbena'` and `'candy'` (asserting `'0.93'` press).

- [ ] **Step 2: Run `npx vitest run tests/motion.test.tsx` to confirm RED**

Expected: FAIL on outdated `0.96`/`1.09` values and missing `'candy'`/`--border-card`.

- [ ] **Step 3: Implement `lib/motion.ts`, `app/globals.css`, chrome hooks & `ThemeSample.tsx` (GREEN)**

- In `lib/motion.ts`: update `MOTION_FEELS` (`formal` `0.985 / 210ms / 1.05`, `semi-formal` `0.965 / 240ms / 1.12`, `playful` `0.93 / 280ms / 1.2` with `popEase: cubic-bezier(0.34, 1.75, 0.64, 1)`).
- In `app/s/[slug]/layout.tsx`: attach `data-chrome={design.chrome}` to the shop layout wrapper.
- In `components/site/Header.tsx`: add `.theme-header` hook keyed off `[data-chrome]` CSS selectors so `/themes/try/*` previews switch header chrome (floating pill bar on `candy`/`botanical`, hard-shadow sticker bar on `poster`, double-rule heritage bar on `heritage`, full-width glass bar on `editorial`/`nocturne`/`craft`).
- In `app/globals.css`:
  - Restore pill buttons (`--radius-button: 9999px`) for `[data-theme]` when `--radius-button` is `9999px`.
  - Add `.theme-card` and `.theme-cta` styles reading `var(--border-card)`, `var(--shadow-card)`, `var(--shadow-btn)` plus distinct `[data-chrome]` hover/press animations (poster offset-shadow push, candy spring pop, editorial satin sheen wipe, craft borderless tonal shift).
- In `components/menu/ProductCard.tsx`, `components/site/Hero.tsx`, and `components/themes/ThemeSample.tsx`: apply `data-chrome={design.chrome}` (in `ThemeSample`) and `.theme-card` / `.theme-cta` so cards and buttons reflect each archetype's real geometry and motion physics.

- [ ] **Step 4: Run tests to verify GREEN and commit Task 2**

Run: `npx vitest run tests/motion.test.tsx`
Expected: PASS.
Commit: `git add lib/motion.ts app/globals.css app/s/[slug]/layout.tsx components/site/Header.tsx components/menu/ProductCard.tsx components/site/Hero.tsx components/themes/ThemeSample.tsx tests/motion.test.tsx && git commit -m "feat: add chrome-specific borders, shadows, header styles, and button physics"`

---

### Task 3: Platform Scroll Reveals, Interactive Theme Shelf & Snappy Page Transitions

**Files:**
- Create: `components/ui/ScrollRevealObserver.tsx`
- Modify: `app/(platform)/layout.tsx`
- Modify: `app/(platform)/themes/page.tsx`
- Modify: `app/globals.css`
- Modify: `components/landing/DesignShelf.tsx`
- Modify: `components/themes/ThemePicker.tsx`
- Modify: `components/site/PageTransition.tsx`
- Modify: `components/site/PageEnter.tsx`
- Modify: `components/signup/wizard-state.ts`
- Modify: `tests/themes-gallery.test.tsx`
- Modify: `tests/landing.test.tsx`
- Modify: `tests/fixtures/signup-input.ts`
- Modify: `tests/signup.test.tsx`
- Modify: `tests/kitchen-admin.test.tsx`

- [ ] **Step 1: Update gallery, landing, and signup tests for the 7 Archetypes & ScrollRevealObserver (RED)**

- Update `tests/themes-gallery.test.tsx` to assert 7 cards (`THEME_IDS`) and 7 `'Try it'` links, and test `previewTheme('maison', ...)` / `/themes/try/roastery`.
- Update `tests/landing.test.tsx` to click `'Candy Crumb, Playful'` (asserting `--motion-press` = `'0.93'`, `.motion-pop`, and `'See all seven designs'`).
- Update `tests/fixtures/signup-input.ts`, `tests/signup.test.tsx`, `tests/kitchen-admin.test.tsx` to use canonical IDs (`candy`, `maison`, `velvet`).
- Add a test verifying `ScrollRevealObserver` marks `.reveal` elements with `data-revealed="true"` when intersecting (and immediately under reduced motion).

- [ ] **Step 2: Run updated tests to confirm RED**

Run: `npx vitest run tests/themes-gallery.test.tsx tests/landing.test.tsx tests/signup.test.tsx tests/kitchen-admin.test.tsx`
Expected: FAIL on 12 vs 7 theme copy/counts and missing `ScrollRevealObserver`.

- [ ] **Step 3: Implement `ScrollRevealObserver`, `.reveal` / `.motion-page` CSS, `PageTransition` timing, `DesignShelf`, `themes/page.tsx`, and `ThemePicker` (GREEN)**

- Create `components/ui/ScrollRevealObserver.tsx` (`'use client'`) that observes `.reveal` elements via `IntersectionObserver` (`threshold: 0.1`, `rootMargin: '0px 0px -40px 0px'`), sets `data-revealed="true"`, and immediately marks everything visible when `prefersReducedMotion()` or `IntersectionObserver` is missing; mount it inside `app/(platform)/layout.tsx`.
- Update `.reveal` in `app/globals.css` so `[data-reveal-ready] .reveal:not([data-revealed])` starts at `opacity: 0; transform: translateY(18px)` and transitions cleanly when `data-revealed="true"`.
- Upgrade `.motion-page` in `app/globals.css` to combine `motion-fade` + `translateY(var(--motion-rise))` settle over `calc(var(--motion-dur) * 1.25)`.
- Tighten `PageTransition.tsx` box-fold timeline from `~1.43s` down to `~0.72s` (`0.26s` close, `0.14s` monogram stamp, route push + `0.1s`, `0.24s` open).
- Update `DesignShelf.tsx`, `app/(platform)/themes/page.tsx`, and `ThemePicker.tsx` for the 7 Theme Archetypes, rendering each specimen with its actual `borderWidth`, `shadow`, `radius`, `displayFont`, and full `motion-pop` feedback on tap.

- [ ] **Step 4: Run tests to verify GREEN and commit Task 3**

Run: `npx vitest run tests/themes-gallery.test.tsx tests/landing.test.tsx tests/signup.test.tsx tests/kitchen-admin.test.tsx tests/motion.test.tsx`
Expected: PASS.
Commit: `git add components/ui/ScrollRevealObserver.tsx app/(platform)/layout.tsx app/(platform)/themes/page.tsx app/globals.css components/landing/DesignShelf.tsx components/themes/ThemePicker.tsx components/site/PageTransition.tsx components/site/PageEnter.tsx components/signup/wizard-state.ts tests/themes-gallery.test.tsx tests/landing.test.tsx tests/fixtures/signup-input.ts tests/signup.test.tsx tests/kitchen-admin.test.tsx && git commit -m "feat: restore platform scroll reveals, snappy page transitions, and 7-archetype gallery"`

---

### Task 4: Post-Checkout "Packed & Ribbon-Wrapped Gift Box" Celebration

**Files:**
- Create: `components/checkout/OrderGiftAnimation.tsx`
- Modify: `components/checkout/SuccessView.tsx`
- Create: `tests/order-gift-animation.test.tsx`

- [ ] **Step 1: Write failing tests in `tests/order-gift-animation.test.tsx` (RED)**

Test `OrderGiftAnimation` and `SuccessView`:
- Renders the gift box SVG stage with `shop.monogram` (or `shop.orderPrefix` fallback) on the seal and treat shapes matching up to 4 items from `order.lines`.
- Has `aria-hidden="true"` on the decorative animation container while `SuccessView` keeps `order.code`, `"Confirm on WhatsApp"`, and `"Track & Pay via UPI"` links enabled and immediately clickable at initial render.
- Under mocked `prefers-reduced-motion: reduce`, marks `data-settled="true"` immediately without running GSAP timelines.

- [ ] **Step 2: Run `npx vitest run tests/order-gift-animation.test.tsx` to confirm RED**

Expected: FAIL (`OrderGiftAnimation` module not found).

- [ ] **Step 3: Implement `OrderGiftAnimation.tsx` and wire into `SuccessView.tsx` (GREEN)**

- Create `components/checkout/OrderGiftAnimation.tsx` with GSAP + inline SVG 4-beat `~1.35s` gift-packing sequence (treat tokens drop -> flaps fold -> `--c-accent` ribbon + bow -> monogram seal stamp) and instant settled reduced-motion fallback.
- Update `components/checkout/SuccessView.tsx` to mount `<OrderGiftAnimation shop={shop} products={products} order={order} />` above `order.code` while keeping `"Confirm on WhatsApp"` and `"Track & Pay via UPI"` immediately interactive at `t = 0`.

- [ ] **Step 4: Run tests to verify GREEN and commit Task 4**

Run: `npx vitest run tests/order-gift-animation.test.tsx`
Expected: PASS.
Commit: `git add components/checkout/OrderGiftAnimation.tsx components/checkout/SuccessView.tsx tests/order-gift-animation.test.tsx && git commit -m "feat: add packed and ribbon-wrapped gift box celebration on order success"`

---

### Task 5: Full Verification Suite & Production Build

**Files:**
- Verify all modified files across the branch.

- [ ] **Step 1: Run full automated verification gates**

Run:
```bash
npm test && npm run typecheck && npm run lint && npm run build
```
Expected: All Vitest suites pass (0 failures), `tsc --noEmit` exits 0, ESLint passes with 0 errors, and `next build` exits 0.
