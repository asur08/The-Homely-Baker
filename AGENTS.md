# AGENTS.md — The Homely Baker Engineering Guidelines

This repository implements The Homely Baker (https://www.thehomelybaker.com), a multi-tenant pre-order platform for Kochi bakeries and destination cafés, built with Next.js 15 (App Router), TypeScript (strict), and Tailwind CSS v4.

## Global Constraints

1. **Brand & Placeholder Discipline**
   - The platform is called **The Homely Baker** and lives at `https://www.thehomelybaker.com` (final, chosen 2026-12-17). Bakers' personal links are `<shop>.thehomelybaker.com`.
   - In code, never type the name or address: use `BRAND_NAME`, `brandDomain()` and `siteUrl()` from `lib/brand.ts`. Changing that one file renames every page. A test fails if a leftover `{PLATFORM}` or `{DOMAIN}` placeholder is typed in `app/` or `components/`.
   - Platform pages (landing, sign-up, login) follow `DESIGN.md`; shops follow `lib/themes.ts`.
   - **Never invent real Eroor shop names, branding, menus, prices, addresses, WhatsApp numbers, UPI IDs, or FSSAI numbers.** All demo data must use clearly marked `eroor-demo` placeholders (`Eroor Crumb & Whisk`, prefix `ED`).
   - Leave `Bakery Website Claude Code Prompt.md` untouched as a reference document.

2. **Money in Integer Paise**
   - Store, pass, and compute all money strictly in integer **paise** (`₹650` = `65000`).
   - Every monetary field uses a `*Paise` suffix (`pricePaise`, `feePaise`, `minDeliveryOrderPaise`, `priceDeltaPaise`, `subtotalPaise`, `deliveryPaise`, `totalPaise`, `depositPaise`, `paidPaise`, `quotePaise`).
   - Format INR exclusively with `formatInr(paise)` using `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.

3. **Multi-Tenant Isolation**
   - Never hard-code shop copy, theme colors, phone numbers, or prices inside components.
   - Scope every repository call, `BroadcastChannel`, and `localStorage` key (`tray:<slug>`, `orders:<slug>`, `enquiries:<slug>`, `settings:<slug>`) by `shopSlug`.

4. **Timezone & Lead-Time**
   - Evaluate all fulfilment dates, same-day cutoffs, and lead-time calculations in `Asia/Kolkata` (`IST`, UTC+5:30).

5. **Motion & Visual Rules**
   - GSAP and Lenis are allowed on shop pages, with one frame loop (the GSAP ticker) and full `prefers-reduced-motion` support: Lenis off, nothing moves or scales, only short (≤ 120 ms) fades. Motion uses `transform` and `opacity` only. Sheets and dialogs mark their scroller `data-lenis-prevent` and stop Lenis while open (`usePageScrollLock`).
   - The SVG bite-mark preloader exists but is off by default (`preloader.enabled: false`); when a shop turns it on it lasts 400–800 ms and never shows on order pages.
   - Product visuals are neutral SVG/shape placeholders matching `product.shape` (`round | square | tall | wide`) and `product.bg`, or demo photos whose origin is written down in `README.md` — never stock or scraped photos.
   - Ensure `>= 4.5:1` WCAG contrast between `ink` and `cream`/`butter` across all theme presets (`candy`, `heritage`, `fresh`).

6. **Code Hygiene & Verification Gates**
   - Keep files and components focused and ≤ ~200 lines where practical.
   - Follow strict TDD (RED -> GREEN -> verify -> commit).
   - Verify with `npm test && npm run typecheck && npm run lint` (and `npm run build` for UI/route changes).

## Design skills (`.claude/skills/`)

- `impeccable`, `ui-ux-pro-max`, `design-taste-frontend` and `lenis` are copied in for design
  reviews and motion work. See `.claude/skills/README.md`.
- They are advice only. These project rules win when they disagree: `DESIGN.md` (Wada No. 263
  palette, Baloo Chettan 2 + Noto Sans Malayalam), `lib/themes.ts`, money in paise, contrast
  `>= 4.5:1`, and **no stock or scraped photos** (Taste Skill asks for "real photographs": ignore
  that part and never run its `photos.mjs`).

## `docs/superpowers/` Workflow

- Product requirements live in `docs/superpowers/specs/`.
- Task-by-task implementation plans live in `docs/superpowers/plans/`.
- Always consult the spec and plan before altering domain schemas, pricing rules, or repository contracts.
