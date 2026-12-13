# Design Spec: On-Demand Box Builder, Operating Hours & Cut-Offs, English-Only Storefront

**Date:** 2026-12-13  
**Status:** Approved decisions — ready for implementation plan

## Summary

Three product refinements across the storefront, kitchen admin, and sign-up wizard:

1. **On-Demand Build-Your-Own Box (`BoxBuilderModal` + Baker Item Approval + Sum-of-Items Pricing):**
   - The menu page (`/s/[slug]/menu`) no longer mounts `BoxBuilder` inline in the left sidebar on initial load.
   - Instead, when a shop has at least one box definition and at least one box-eligible item, the menu offers an optional **"Build a custom box"** trigger card/button (and clicking `"Add to box"` on a box-only item also opens it).
   - Choosing it opens a dedicated modal window (`BoxBuilderModal`) showing **only** items that specific baker has approved for boxes:
     - `orderStyle === 'box'` items matching `boxGroup`, **plus**
     - `orderStyle === 'simple'` items where `allowInBox === true` (cakes with `options` or `enquiry` are never mixed into boxes unless explicitly eligible, and defaults remain `false` for large items).
   - **Pricing:** A custom box's total `pricePaise` equals the **sum of the selected items' `pricePaise`** (recomputed server-side in `recalculateOrderTotals()`, never trusting client totals).
   - Bakers toggle `allowInBox` per simple item in Kitchen → Menu (`ProductEditor`) and at sign-up (`SimpleProductFields`), and can turn on a default box configuration in Kitchen → Settings.

2. **Remove Malayalam Toggle (English-Only):**
   - Remove `LanguageToggle` from storefront `Header`, remove `LanguageProvider` / `useT()` / `lib/i18n/*` plumbing, and remove the `മലയാളം or English` showcase card from the landing page (`CustomerView.tsx`) along with Malayalam-only `.woff2` font loads.

3. **Structured Baker Operating Hours vs. Order Cut-Off:**
   - Bakers set **Opens at** (`openTime`, e.g. `10:00`), **Closes at** (`closeTime`, e.g. `21:00`), and **Same-day order cut-off** (`sameDayCutoff`, e.g. `18:00`) in sign-up (`RulesStep`) and Kitchen → Settings (`SettingsView`).
   - Validation ensures `openTime < closeTime` and `sameDayCutoff <= closeTime`.
   - After `sameDayCutoff` (e.g., 6:00 PM), **only today (same-day) orders stop** — tomorrow and later dates remain open while pickups/deliveries continue until `closeTime` (e.g., 9:00 PM).
   - Storefront (`LeadTimeNote`, `StepHow`, `Footer`) displays both operating hours and cut-off clearly (e.g. `"Open 10:00 AM – 9:00 PM · Same-day orders close at 6:00 PM IST"`).
