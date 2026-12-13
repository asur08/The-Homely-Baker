# On-Demand Box Builder, Operating Hours & English-Only Storefront Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move Build-Your-Own Box into an on-demand modal populated solely with baker-approved items priced by sum-of-items, add structured baker operating hours alongside same-day order cut-offs, and remove the Malayalam language toggle across the app.

**Architecture:** Extend `Product` (`allowInBox?: boolean`) and `ShopConfig` (`openTime?: string`, `closeTime?: string`, `boxEnabled` via `boxes`) in `lib/types.ts` and `lib/schemas.ts`, update `recalculateOrderTotals()` in `lib/pricing.ts` to compute box totals from selected item prices, replace inline `BoxBuilder` in `MenuClient.tsx` with a `BoxBuilderModal` portal/dialog, strip `LanguageProvider` / `useT()` / `LanguageToggle` cleanly to plain English strings, and add operating hours inputs to `RulesStep` and `SettingsView` with clear storefront/checkout display.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Zod 4, Zustand, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-13-box-hours-and-english-only-design.md`

## Global Constraints

- Money must be stored, passed, and computed strictly in integer **paise** (`*Paise` suffix) and formatted exclusively with `formatInr(paise)`.
- Scope all repository calls, `BroadcastChannel`, and `localStorage` keys (`tray:<slug>`, `orders:<slug>`, etc.) by `shopSlug`; never hard-code shop copy or prices inside components.
- Evaluate all fulfilment dates, cut-offs, and lead times in `Asia/Kolkata` (`IST`, UTC+5:30).
- Modals/dialogs must mark their scroll container `data-lenis-prevent` and call `usePageScrollLock(open)`.
- Motion obeys `prefers-reduced-motion` (`transform` and `opacity` only); keep files modular and `<= ~200` lines where practical.
- Strict TDD (`RED -> GREEN -> verify -> commit`), passing `npm test && npm run typecheck && npm run lint && npm run build`.

## Review Focus

1. **Client-tampered box price at checkout:** If a POST payload sends `pricePaise: 100` on a box line containing four ₹150 items, `recalculateOrderTotals()` must ignore client `pricePaise` and recompute `60000` (₹600) from the shop's `Product` records.
2. **Unapproved item injected into a box:** If a customer/request tries to put a celebration cake (`orderStyle: 'options'`), custom cake (`orderStyle: 'enquiry'`), or a `simple` item with `allowInBox !== true` into a box, `recalculateOrderTotals()` and the UI picker must reject/exclude it.
3. **Partial/unfilled box vs. running sum:** Opening `BoxBuilderModal` before filling all slots must show the running sum of filled slots (`₹0` when empty) and block committing until all slots are filled; switching box size from 6 down to 4 preserves the first 4 items and recalculates their sum.
4. **Operating hours vs. same-day cut-off boundary:** When `openTime = '10:00'`, `closeTime = '21:00'`, and `sameDayCutoff = '18:00'`, visiting at `18:30 IST` must disable *today* (`Past 18:00 cutoff`) while keeping tomorrow and subsequent non-closed days selectable. Also validate `openTime < closeTime` and `sameDayCutoff <= closeTime` in settings/signup forms.
5. **Removed i18n leftovers:** No component or layout may reference `LanguageProvider`, `LanguageToggle`, `useT()`, `lib/i18n/*`, or render `മലയാളം` toggle UI; `app/(platform)/layout.tsx` must render cleanly without missing font imports.

---

### Task 1: Schema, Types & Sum-of-Items Box Pricing (`allowInBox` + `openTime`/`closeTime`)

**Files:**
- Modify: `lib/types.ts`
- Modify: `lib/schemas.ts`
- Modify: `lib/pricing.ts`
- Test: `tests/pricing-and-links.test.ts` (and `tests/themes-and-schema.test.ts`)

**Interfaces:**
- Produces on `Product`: `allowInBox?: boolean`
- Produces on `ShopConfig`: `openTime?: string`, `closeTime?: string`
- Produces helper in `lib/pricing.ts`: `isProductAllowedInBox(product: Product, boxGroup: string): boolean` and `calculateBoxTotalPaise(items: { productId: string; qty: number }[], productMap: Map<string, Product>): number`
- Produces helper in `lib/shop-builder.ts` / `lib/format.ts`: `formatTime12h(hhmm: string): string` and `formatOperatingHours(openTime?: string, closeTime?: string, closedDays?: number[]): string`

- [ ] **Step 1: Write failing tests for `allowInBox`, sum-of-items box pricing, unapproved item rejection, and `openTime`/`closeTime` schema validation**

Add tests in `tests/pricing-and-links.test.ts`:
- `recalculateOrderTotals` sums selected items' `pricePaise` for `type: 'box'` lines (ignoring client `pricePaise`), accepts `orderStyle: 'simple'` items with `allowInBox: true`, and rejects `orderStyle: 'simple'` items without `allowInBox: true` as well as `options` items.
- `ProductSchema` and `SimpleProductInputSchema` accept `allowInBox: true | false`.
- `ShopConfigSchema` accepts optional `openTime` and `closeTime` in `HH:mm` format.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/pricing-and-links.test.ts`
Expected: FAIL (missing `allowInBox`, flat box price used instead of sum).

- [ ] **Step 3: Implement schema fields, `isProductAllowedInBox`, and sum-of-items `recalculateBoxLine`**

Update `lib/types.ts` (`Product.allowInBox?: boolean`, `ShopConfig.openTime?: string`, `ShopConfig.closeTime?: string`), `lib/schemas.ts` (`ProductSchema`, `SimpleProductInputSchema`, `ShopConfigSchema`, `SignupInputSchema`), and `lib/pricing.ts`:
```ts
export function isProductAllowedInBox(product: Product, boxGroup: string): boolean {
  if (!product.active) return false;
  if (product.orderStyle === 'box') return product.boxGroup === boxGroup;
  return product.orderStyle === 'simple' && product.allowInBox === true;
}
```
In `recalculateBoxLine`, validate each item with `isProductAllowedInBox(product, boxDef.group)`, sum `product.pricePaise * item.qty` into `pricePaise`, and return canonical line.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/pricing-and-links.test.ts tests/order-validation.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/types.ts lib/schemas.ts lib/pricing.ts tests/pricing-and-links.test.ts
git commit -m "feat: add allowInBox, operating hours schema fields, and sum-of-items box pricing"
```

---

### Task 2: Operating Hours Formatting, Sign-Up (`RulesStep`), Kitchen Settings & Storefront Display

**Files:**
- Modify: `lib/format.ts` (add `formatTime12h`, `formatOperatingHours`)
- Modify: `lib/shop-builder.ts` (accept `openTime`, `closeTime`, `allowInBox`, format `hours`)
- Modify: `components/signup/wizard-state.ts` & `components/signup/steps/RulesStep.tsx`
- Modify: `components/kitchen/settings-form.ts` & `components/kitchen/SettingsView.tsx`
- Modify: `components/menu/LeadTimeNote.tsx` & `components/checkout/StepHow.tsx`
- Modify: `tenants/eroor-demo/config.ts` & `tenants/candy-demo/config.ts` (set explicit `openTime` & `closeTime`)
- Test: `tests/signup.test.tsx`, `tests/lead-time.test.ts`, `tests/kitchen-admin.test.tsx`

**Interfaces:**
- Consumes: `ShopConfig.openTime`, `ShopConfig.closeTime`, `ShopConfig.sameDayCutoff`
- Produces: `formatTime12h(hhmm: string): string`, `formatOperatingHours(openTime: string, closeTime: string, closedDays: number[]): string`

- [ ] **Step 1: Write failing tests for operating hours validation, settings save, lead-time boundary at 6 PM cut-off vs 9 PM close, and storefront hours display**

Add tests verifying:
- `shopFromForm` rejects `openTime >= closeTime` and `sameDayCutoff > closeTime` with clear messages, and updates `shop.hours` automatically from `openTime` + `closeTime` + `closedDays`.
- `calculateEarliestDates` with `openTime: '10:00'`, `closeTime: '21:00'`, `sameDayCutoff: '18:00'` evaluated at `18:30 IST` disables *today* (`Past 18:00 cutoff`) while leaving tomorrow enabled.
- `LeadTimeNote` displays both operating hours (`10:00 AM – 9:00 PM` or `shop.hours`) and same-day cut-off (`6:00 PM IST`).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/lead-time.test.ts tests/kitchen-admin.test.tsx tests/signup.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement `formatTime12h` / `formatOperatingHours` and wire `openTime` + `closeTime` into Sign-Up, Settings, and Storefront**

- Default `openTime = '10:00'`, `closeTime = '21:00'`, `sameDayCutoff = '18:00'` in `wizard-state.ts` (and `'10:30'` / `'20:30'` in `eroor-demo/config.ts`).
- Add **Opens at**, **Closes at**, and **Same-day order cut-off** time inputs in `RulesStep.tsx` and `SettingsView.tsx` with the helper note: `"Pickups and deliveries run until closing time. Orders placed after the cut-off schedule for tomorrow or later."`
- Update `LeadTimeNote.tsx` and `StepHow.tsx` to display `formatTime12h(shop.sameDayCutoff)` and `shop.hours`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/lead-time.test.ts tests/kitchen-admin.test.tsx tests/signup.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/format.ts lib/shop-builder.ts components/signup/ components/kitchen/settings-form.ts components/kitchen/SettingsView.tsx components/menu/LeadTimeNote.tsx components/checkout/StepHow.tsx tenants/ tests/
git commit -m "feat: add structured operating hours alongside same-day order cut-off"
```

---

### Task 3: On-Demand `BoxBuilderModal`, Sum-of-Items Live UI & Baker Box Approval in Kitchen

**Files:**
- Create: `components/menu/BoxBuilderModal.tsx`
- Modify: `components/menu/BoxBuilder.tsx` (sum-of-items running total, per-item price displayed on approved items, clean slot layout)
- Modify: `components/menu/MenuClient.tsx` (remove inline `BoxBuilder` from left sidebar; show `"Build a box"` option card/button when eligible items exist; open `BoxBuilderModal` on demand or when clicking a box-only item / `?box=`)
- Modify: `components/menu/ProductCard.tsx` (show per-piece `formatInr(product.pricePaise)` and `"Add to box"` button on `box`-only items; keep `+ Add` on `simple` items even when `allowInBox: true`)
- Modify: `components/menu/MobileTrayBar.tsx` (remove automatic box-builder assumption if no open box; allow opening modal)
- Modify: `components/signup/SimpleProductFields.tsx` & `components/kitchen/ProductEditor.tsx` (add `"Allow in Build-Your-Own Box"` checkbox when `orderStyle === 'simple'`)
- Modify: `components/kitchen/SettingsView.tsx` & `components/kitchen/settings-form.ts` (add `"Offer Build-Your-Own Box"` toggle that ensures a default `BoxDefinition` `[4, 6, 12]` exists when turned on)
- Test: `tests/tray-and-menu.test.tsx`, `tests/checkout-flow.test.tsx`, `tests/design-audit-f2-sheet-scroll.test.tsx`

**Interfaces:**
- Consumes: `isProductAllowedInBox` from `lib/pricing.ts`, `usePageScrollLock` from `components/site/SmoothScrollProvider.tsx`
- Produces: `<BoxBuilderModal open={boxModalOpen} onClose={...} ... />` (`role="dialog"`, `aria-modal="true"`, `data-lenis-prevent`, `usePageScrollLock(open)`)

- [ ] **Step 1: Write failing tests for on-demand BoxBuilderModal, baker-approved item filtering, sum-of-items total, and `allowInBox` toggle**

Add tests in `tests/tray-and-menu.test.tsx`:
- On initial render of `MenuClient`, `box-builder` dialog is **not** open/visible in the sidebar.
- Clicking `"Build a box"` opens a `role="dialog"` window showing **only** items where `isProductAllowedInBox(p, box.group)` is true (e.g., excludes `Signature Celebration Cake` and unapproved `simple` items; includes `box` items and `allowInBox: true` simple items).
- Adding 2 × ₹130 macarons and 2 × ₹150 cheesecakes updates the modal CTA to `Add box to basket · ₹560` and commits `pricePaise: 56000` to the tray.
- In `ProductEditor`, toggling `"Allow in Build-Your-Own Box"` saves `allowInBox: true` on a `simple` product.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/tray-and-menu.test.tsx tests/checkout-flow.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement `BoxBuilderModal`, sum-of-items `BoxBuilder`, `MenuClient` trigger, and `allowInBox` Kitchen controls**

- Remove `BoxBuilder` from `MenuClient`'s left sidebar (`leftDockRef` holds only `TrayPanel`).
- Render a concise **"Build a custom box"** trigger card/banner in the menu column whenever `boxEligibleProducts.length > 0 && shop.boxes.length > 0`.
- Build `BoxBuilderModal` with `usePageScrollLock(open)` and `data-lenis-prevent`, Escape key close, and `BoxBuilder` inside computing `boxTotalPaise = slots.reduce((sum, id) => sum + (id ? (productMap.get(id)?.pricePaise ?? 0) : 0), 0)`.
- Add `allowInBox` checkbox to `SimpleProductFields.tsx` (when `orderStyle === 'simple'`) and `offerBox` toggle to `SettingsView.tsx` / `settings-form.ts`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/tray-and-menu.test.tsx tests/checkout-flow.test.tsx tests/design-audit-f2-sheet-scroll.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/menu/ components/kitchen/ components/signup/ tests/tray-and-menu.test.tsx tests/checkout-flow.test.tsx
git commit -m "feat: move BoxBuilder to on-demand modal with baker-approved items and sum-of-items pricing"
```

---

### Task 4: Remove Malayalam Toggle & Unused i18n Plumbing

**Files:**
- Delete: `components/i18n/LanguageToggle.tsx`
- Delete: `components/i18n/LanguageProvider.tsx`
- Delete: `lib/i18n/dictionary.ts`
- Delete: `lib/i18n/lang.ts`
- Delete: `tests/i18n.test.tsx`
- Modify: `app/s/[slug]/(site)/layout.tsx` (remove `cookies()` `lang` read and `<LanguageProvider>`)
- Modify: `components/site/Header.tsx` (remove `<LanguageToggle />` and `useT()`)
- Modify: `components/site/PausedBanner.tsx` (plain English)
- Modify: `components/menu/MenuFilters.tsx`, `components/menu/MenuProductGrid.tsx`, `components/menu/ProductCard.tsx`, `components/menu/BoxBuilder.tsx`, `components/menu/TrayPanel.tsx`, `components/menu/MobileTrayBar.tsx` (replace `useT()` with plain English strings)
- Modify: `components/checkout/CheckoutModal.tsx`, `components/checkout/StepHow.tsx`, `components/checkout/StepWho.tsx`, `components/checkout/StepReview.tsx`
- Modify: `components/order/OrderStatusClient.tsx`
- Modify: `components/landing/CustomerView.tsx` (remove `മലയാളം or English` showcase card and `orderMalayalam` import)
- Modify: `app/(platform)/layout.tsx` (remove unused Malayalam local font imports)
- Modify: `tests/audit-round3.test.tsx` (remove `L11: Malayalam shown off` assertions and update font check)

- [ ] **Step 1: Update tests to assert no Malayalam toggle or `മലയാളം` UI exists**

In `tests/audit-round3.test.tsx`, replace `L11: Malayalam shown off` with assertions verifying `Header` renders no language toggle and the landing page contains no `മലയാളം` toggle card. Delete `tests/i18n.test.tsx`.

- [ ] **Step 2: Run affected tests to verify they fail before cleanup**

Run: `npx vitest run tests/audit-round3.test.tsx tests/storefront-smoke.test.tsx`
Expected: FAIL (Malayalam text/toggle still present)

- [ ] **Step 3: Remove `LanguageToggle`, `LanguageProvider`, `lib/i18n/*`, `useT()` usages, and landing Malayalam card**

Replace every `t('key')` call cleanly with its canonical English label, remove `<LanguageToggle />` from `Header.tsx`, unwrap `LanguageProvider` from `app/s/[slug]/(site)/layout.tsx`, remove the Malayalam card from `CustomerView.tsx`, and simplify `app/(platform)/layout.tsx` to `Fraunces`, `DM_Sans`, and `IBM_Plex_Mono`.

- [ ] **Step 4: Run full verification suite (`npm test && npm run typecheck && npm run lint && npm run build`)**

Run: `npm test && npm run typecheck && npm run lint && npm run build`
Expected: 0 test failures, 0 type errors, 0 lint warnings/errors, clean production build.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: remove Malayalam language toggle and simplify storefront to English"
```
