# `{PLATFORM}` Approach A (Stage 1 Demo) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Stage 1 1-week pitch-first demo of `{PLATFORM}` behind `/s/eroor-demo` (`NEXT_PUBLIC_DATA_MODE=demo`), covering the destination bakery storefront, all 4 order styles, shared lead-time tray, 3-step WhatsApp/UPI checkout, custom cake enquiry form, and mobile kitchen board with `Quote → Convert to Order` and live `Confirmed ₹` proof tracking.

**Architecture:** Next.js 15 App Router + TypeScript strict + Tailwind CSS v4 with shop theme CSS variables. Data access sits behind `ShopRepository` and `OrderRepository` interfaces so Stage 1 runs offline/free on typed `/tenants/<slug>/` files + namespaced `localStorage` + `BroadcastChannel`, ready for Supabase in Stage 2 without UI rewrites. All money is stored and computed as integer paise, and all fulfilment dates are evaluated in `Asia/Kolkata` (`IST`).

**Tech Stack:** Next.js 15 (App Router), TypeScript (strict), Tailwind CSS v4, Zustand, React Hook Form + Zod, `lucide-react`, `qrcode`, `next/font`, Vitest + React Testing Library.

**Spec:** [prd-kochi-bakery-platform.md](file:///Users/lakshmi/.gemini/antigravity/brain/e93d21b8-f2ab-4dab-8117-308edddf3234/prd-kochi-bakery-platform.md)

## Global Constraints
- Brand placeholder: keep `{PLATFORM}` everywhere until name is chosen; never invent real Eroor shop names, branding, prices, addresses, or FSSAI numbers (use clearly marked `eroor-demo` placeholders).
- Money: always integer paise (`₹650` = `65000`); format via `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.
- Multi-tenant isolation: zero hard-coded shop copy, colors, or prices in components; every repository call and storage key (`tray:<slug>`, `orders:<slug>`, `enquiries:<slug>`, `settings:<slug>`) is scoped by `shopSlug`.
- Stage 1 motion: lightweight Tailwind/CSS transitions only (no GSAP, Lenis, SVG bite-mark preloader, or 3D box-fold in Stage 1).
- Images: neutral SVG/shape placeholders matching `product.shape` (`round | square | tall | wide`) and `product.bg`; no stock or scraped images.
- Code hygiene & gates: components ≤ ~200 lines; write `AGENTS.md` in project root for Antigravity; run `npm run typecheck && npm run lint && npm test && npm run build` after each task.
- Design inspiration (`21st` MCP): For UI tasks (Tasks 5–8), you may consult the `21st` MCP server for structural/component inspiration when helpful, always adapting components to the brief's preset tokens (`--c-*`), fonts, and Stage 1 lightweight CSS constraints.

## Review Focus
1. **IST cutoff boundary (`sameDayCutoff: "11:00"`) & timezone drift:** Buyer ordering at 10:59 IST vs 11:01 IST when host clock is UTC -> `calculateEarliestDates` must convert `now` to `Asia/Kolkata` before comparing cutoff and adding `leadHours` (covered in Task 3).
2. **Stale/tampered client tray totals:** Client `localStorage` prices must never be trusted -> `recalculateOrderTotals` must recompute `subtotalPaise`, `deliveryPaise`, and `totalPaise` from canonical `ShopConfig` + `Product[]` (covered in Task 2).
3. **Unfinished box checkout:** Trying to check out while any `box` line has `filled < size` must stay blocked with exact shortfall count (covered in Task 6).
4. **Cross-shop storage leakage:** Writing orders, enquiries, or tray items under `eroor-demo` must never appear under another shop slug `other-shop` (covered in Task 4).
5. **Enquiry conversion & `Confirmed ₹` proof accounting:** Unconfirmed `new` orders must NOT count toward `Confirmed ₹`; converting an enquiry sets `status: 'confirmed'`, adds zone `deliveryPaise` if `method === 'delivery'`, and UPI link requests `depositPaise` while `paymentStatus === 'unpaid'` (covered in Tasks 2, 4, and 8).

---

### Task 1: Project Scaffold, `AGENTS.md`, Theme Presets & Tenant Config Schema

**Files:**
- Create: `AGENTS.md`
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `next.config.ts`, `app/globals.css`
- Create: `lib/types.ts`, `lib/schemas.ts`, `lib/themes.ts`, `lib/format.ts`
- Create: `tenants/eroor-demo/config.ts`, `tenants/eroor-demo/products.ts`, `tenants/eroor-demo/copy.ts`
- Test: `tests/themes-and-schema.test.ts`

**Interfaces:**
- Produces:
  - `ShopConfig`, `Product`, `BoxDefinition`, `OptionGroup`, `ThemeTokens`, `ThemePresetName` (`lib/types.ts`)
  - `ShopConfigSchema`, `ProductSchema` (`lib/schemas.ts`)
  - `THEME_PRESETS`, `resolveThemeTokens(config: ShopConfig): ThemeTokens`, `contrastRatio(hexA: string, hexB: string): number` (`lib/themes.ts`)
  - `formatInr(paise: number): string` (`lib/format.ts`)

- [ ] **Step 1: Scaffold Next.js 15 + TypeScript + Tailwind v4 project and install dependencies**

Create the project in `/Users/lakshmi/Documents/GitHub/Bakery Website` (keeping `Bakery Website Claude Code Prompt.md` as reference), initialize git, scaffold Next.js 15 App Router with TypeScript strict + Tailwind v4, install `zustand`, `react-hook-form`, `zod`, `@hookform/resolvers`, `lucide-react`, `qrcode`, `@types/qrcode`, and dev deps `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`. Add `"typecheck": "tsc --noEmit"` and `"test": "vitest run"` scripts to `package.json`. Create `AGENTS.md` encoding the Global Constraints and `docs/superpowers/` workflow.

- [ ] **Step 2: Write the failing schema, money formatting, and WCAG contrast tests**

```ts
// tests/themes-and-schema.test.ts
import { describe, expect, it } from 'vitest';
import { ShopConfigSchema, ProductSchema } from '@/lib/schemas';
import { THEME_PRESETS, contrastRatio, resolveThemeTokens } from '@/lib/themes';
import { formatInr } from '@/lib/format';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { products as eroorProducts } from '@/tenants/eroor-demo/products';

describe('theme presets and tenant config', () => {
  it('ensures >= 4.5:1 contrast between ink and cream/butter across all presets', () => {
    for (const preset of Object.values(THEME_PRESETS)) {
      expect(contrastRatio(preset.ink, preset.cream)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(preset.ink, preset.butter)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('validates eroor-demo config and all 4 order styles in products', () => {
    const parsedConfig = ShopConfigSchema.parse(eroorConfig);
    const parsedProducts = eroorProducts.map((p) => ProductSchema.parse(p));
    const styles = new Set(parsedProducts.map((p) => p.orderStyle));
    expect(styles).toEqual(new Set(['box', 'options', 'simple', 'enquiry']));
    expect(resolveThemeTokens(parsedConfig).ink).toBeTruthy();
  });

  it('formats paise as rounded INR currency', () => {
    expect(formatInr(65000)).toBe('₹650');
    expect(formatInr(125000)).toBe('₹1,250');
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm test -- tests/themes-and-schema.test.ts`
Expected: FAIL with module-not-found errors for `@/lib/schemas`, `@/lib/themes`, `@/lib/format`, and `@/tenants/eroor-demo/*`.

- [ ] **Step 4: Implement types, Zod schemas, theme presets, `formatInr`, and `eroor-demo` tenant files**

Implement:
- `lib/types.ts`: all domain types (`ShopConfig`, `Product`, `TrayLine`, `Order`, `Enquiry`, `ShopSettings`) with money strictly in `Paise` fields (`pricePaise`, `subtotalPaise`, `deliveryPaise`, `totalPaise`, `depositPaise`, `paidPaise`, `quotePaise`).
- `lib/schemas.ts`: Zod validators for `ShopConfigSchema`, `ProductSchema`, `CheckoutInputSchema`, `EnquiryInputSchema`.
- `lib/themes.ts`: `candy`, `heritage`, `fresh` palettes matching PRD Section 4, `resolveThemeTokens`, and relative-luminance `contrastRatio`.
- `lib/format.ts`: `formatInr(paise: number)` using `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.
- `tenants/eroor-demo/{config,products,copy}.ts`: Fictional Eroor destination café (`Eroor Crumb & Whisk`, slug `eroor-demo`, prefix `ED`, preset `fresh`, placeholder FSSAI/address/WhatsApp/UPI) with sample products across all 4 `orderStyle`s: macarons & mini Biscoff-style cheesecakes (`box`), wheat cinnamon roll pack (`simple`), signature celebration cake (`options`), and custom tiered cake (`enquiry`).

- [ ] **Step 5: Run verification**

Run: `npm test -- tests/themes-and-schema.test.ts && npm run typecheck && npm run lint`
Expected: PASS (3/3 tests, 0 TS/lint errors).

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: scaffold Next.js 15 workspace, schemas, themes, and eroor-demo tenant"
```

---

### Task 2: Authoritative Pricing, Order Code, WhatsApp & UPI Domain Logic

**Files:**
- Create: `lib/pricing.ts`, `lib/order-code.ts`, `lib/whatsapp.ts`, `lib/upi.ts`
- Test: `tests/pricing-and-links.test.ts`

**Interfaces:**
- Consumes: `ShopConfig`, `Product`, `TrayLine`, `Order`, `Enquiry` (`lib/types.ts`)
- Produces:
  - `calculateOptionLineUnitPaise(product: Product, choices: Record<string, string | boolean>): number`
  - `recalculateOrderTotals(config: ShopConfig, products: Product[], lines: TrayLine[], method: 'pickup' | 'delivery', zoneId?: string): { lines: TrayLine[]; subtotalPaise: number; deliveryPaise: number; totalPaise: number }`
  - `calculateEnquiryTotalPaise(config: ShopConfig, quotePaise: number, method: 'pickup' | 'delivery', zoneId?: string): { subtotalPaise: number; deliveryPaise: number; totalPaise: number }`
  - `generateOrderCode(prefix: string, existingCodes?: Set<string>): string`
  - `buildWhatsAppOrderUrl(config: ShopConfig, order: Order, products: Product[]): string`
  - `buildWhatsAppEnquiryUrl(config: ShopConfig, enquiry: Enquiry): string`
  - `buildWhatsAppQuoteUrl(config: ShopConfig, enquiry: Enquiry, orderCode?: string): string`
  - `buildUpiLink(config: ShopConfig, order: Pick<Order, 'code' | 'totalPaise' | 'depositPaise' | 'paidPaise' | 'paymentStatus'>): { url: string; amountRupees: number; label: string }`

- [ ] **Step 1: Write failing tests for server-equivalent pricing, UPI deposit rules, and WhatsApp links**

```ts
// tests/pricing-and-links.test.ts
import { describe, expect, it } from 'vitest';
import { recalculateOrderTotals, calculateEnquiryTotalPaise } from '@/lib/pricing';
import { buildUpiLink } from '@/lib/upi';
import { buildWhatsAppOrderUrl } from '@/lib/whatsapp';
import { generateOrderCode } from '@/lib/order-code';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

describe('pricing, order codes, UPI and WhatsApp builders', () => {
  it('recomputes tray line prices from canonical config/products and ignores tampered client prices', () => {
    const simpleProd = products.find((p) => p.orderStyle === 'simple')!;
    const optProd = products.find((p) => p.orderStyle === 'options')!;
    const boxDef = config.boxes[0];
    const boxProd = products.find((p) => p.boxGroup === boxDef.group)!;

    const result = recalculateOrderTotals(
      config,
      products,
      [
        { type: 'simple', productId: simpleProd.id, qty: 2, pricePaise: 100 },
        { type: 'box', boxId: boxDef.id, size: boxDef.sizes[0].size, items: [{ productId: boxProd.id, qty: boxDef.sizes[0].size }], pricePaise: 100 },
        { type: 'options', productId: optProd.id, choices: { weight: '1', eggless: true, message: 'Happy Bday' }, qty: 1, pricePaise: 100 },
      ],
      'delivery',
      config.deliveryZones[0].id
    );

    expect(result.subtotalPaise).toBeGreaterThan(300);
    expect(result.deliveryPaise).toBe(config.deliveryZones[0].feePaise);
    expect(result.totalPaise).toBe(result.subtotalPaise + result.deliveryPaise);
  });

  it('adds zone delivery fee to enquiry quote subtotal when delivery is chosen', () => {
    const totals = calculateEnquiryTotalPaise(config, 250000, 'delivery', config.deliveryZones[0].id);
    expect(totals).toEqual({
      subtotalPaise: 250000,
      deliveryPaise: config.deliveryZones[0].feePaise,
      totalPaise: 250000 + config.deliveryZones[0].feePaise,
    });
  });

  it('builds UPI deep link for deposit first, then balance, then full total', () => {
    const dep = buildUpiLink(config, { code: 'ED-4F88', totalPaise: 250000, depositPaise: 100000, paidPaise: 0, paymentStatus: 'unpaid' });
    expect(dep.amountRupees).toBe(1000);
    expect(dep.url).toContain('am=1000');

    const bal = buildUpiLink(config, { code: 'ED-4F88', totalPaise: 250000, depositPaise: 100000, paidPaise: 100000, paymentStatus: 'deposit_paid' });
    expect(bal.amountRupees).toBe(1500);
    expect(bal.url).toContain('am=1500');
  });

  it('generates unambiguous order codes without 0/O/1/I/L and builds wa.me summary', () => {
    const code = generateOrderCode('ED');
    expect(code).toMatch(/^ED-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/);
    const url = buildWhatsAppOrderUrl(config, {
      id: '1', shopSlug: config.slug, code, status: 'new', paymentStatus: 'unpaid',
      paidPaise: 0, depositPaise: 0, customerName: 'Meera', whatsapp: '9876543210',
      method: 'pickup', fulfilDate: '2026-12-10', slotId: config.slots[0].id,
      lines: [], subtotalPaise: 50000, deliveryPaise: 0, totalPaise: 50000,
      source: 'site', createdAt: new Date().toISOString(), statusChangedAt: new Date().toISOString(),
    }, products);
    expect(url).toContain(`https://wa.me/${config.whatsapp}`);
    expect(url).toContain(code);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/pricing-and-links.test.ts`
Expected: FAIL with missing module errors.

- [ ] **Step 3: Implement `lib/pricing.ts`, `lib/order-code.ts`, `lib/upi.ts`, `lib/whatsapp.ts`**

Ensure `recalculateOrderTotals` throws explicit validation errors if a product ID or box size is invalid or a box item count != `size`, and computes all amounts strictly from canonical config/products in paise.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/pricing-and-links.test.ts && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/ tests/pricing-and-links.test.ts && git commit -m "feat: add canonical paise pricing, order codes, UPI and WhatsApp builders"
```

---

### Task 3: IST Lead-Time & Slot Availability Engine

**Files:**
- Create: `lib/lead-time.ts`, `lib/slots.ts`
- Test: `tests/lead-time.test.ts`

**Interfaces:**
- Consumes: `ShopConfig`, `Product`, `TrayLine`, `Order` (`lib/types.ts`)
- Produces:
  - `toIstDateString(date: Date): string` (`YYYY-MM-DD`)
  - `calculateEarliestDates(params: { config: ShopConfig; products: Product[]; lines: TrayLine[]; soldOutProductIdsByDay?: Record<string, string[]>; now?: Date }): { earliestDate: string | null; reasonItemName: string | null; reasonHours: number; days: { date: string; label: string; enabled: boolean; disabledReason?: string }[] }`
  - `getSlotAvailability(config: ShopConfig, orders: Order[], date: string): { id: string; label: string; remaining: number; full: boolean }[]`

- [ ] **Step 1: Write failing tests for IST cutoff, max lead time across tray, closed days, and seasonal windows**

```ts
// tests/lead-time.test.ts
import { describe, expect, it } from 'vitest';
import { calculateEarliestDates } from '@/lib/lead-time';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

describe('IST lead-time calculation', () => {
  it('allows same-day before 11:00 IST for 0h items and pushes to next day at 11:05 IST', () => {
    const sameDayItem = { ...products.find((p) => p.orderStyle === 'simple')!, leadHours: 0 };
    const beforeCutoff = new Date('2026-12-04T05:15:00Z'); // 10:45 IST
    const afterCutoff = new Date('2026-12-04T05:35:00Z');  // 11:05 IST

    const r1 = calculateEarliestDates({ config, products: [sameDayItem], lines: [{ type: 'simple', productId: sameDayItem.id, qty: 1, pricePaise: 100 }], now: beforeCutoff });
    const r2 = calculateEarliestDates({ config, products: [sameDayItem], lines: [{ type: 'simple', productId: sameDayItem.id, qty: 1, pricePaise: 100 }], now: afterCutoff });

    expect(r1.earliestDate).toBe('2026-12-04');
    expect(r2.earliestDate).toBe('2026-12-05');
  });

  it('uses the longest leadHours in a mixed tray and skips closedDays', () => {
    const fast = { ...products.find((p) => p.orderStyle === 'simple')!, id: 'fast', leadHours: 6 };
    const slow = { ...products.find((p) => p.orderStyle === 'options')!, id: 'slow', name: 'Celebration Cake', leadHours: 48 };
    const cfg = { ...config, closedDays: [0] }; // Sunday closed
    const fridayMorning = new Date('2026-12-04T04:00:00Z'); // Fri 09:30 IST -> +48h = Sun (closed) -> Mon 2026-12-07

    const res = calculateEarliestDates({
      config: cfg,
      products: [fast, slow],
      lines: [
        { type: 'simple', productId: 'fast', qty: 1, pricePaise: 100 },
        { type: 'options', productId: 'slow', choices: {}, qty: 1, pricePaise: 100 },
      ],
      now: fridayMorning,
    });

    expect(res.earliestDate).toBe('2026-12-07');
    expect(res.reasonItemName).toBe('Celebration Cake');
    expect(res.reasonHours).toBe(48);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/lead-time.test.ts`
Expected: FAIL with missing module errors.

- [ ] **Step 3: Implement `lib/lead-time.ts` and `lib/slots.ts`**

Use `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', ... })` for deterministic IST date/time extraction regardless of host timezone. Return explicit `disabledReason` labels (`"Closed"`, `"Sold out"`, `"Needs 48h notice"`, `"Seasonal"`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/lead-time.test.ts && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/lead-time.ts lib/slots.ts tests/lead-time.test.ts && git commit -m "feat: add IST lead-time and slot capacity engine"
```

---

### Task 4: Repository Interfaces, Demo Store (`localStorage` + `BroadcastChannel`), Proof Metrics & Cross-Shop Isolation

**Files:**
- Create: `lib/repo/types.ts`, `lib/repo/demo.ts`, `lib/repo/index.ts`, `lib/proof.ts`
- Test: `tests/repo-and-proof.test.ts`

**Interfaces:**
- Consumes: `ShopConfig`, `Product`, `Order`, `Enquiry`, `ShopSettings` (`lib/types.ts`), `recalculateOrderTotals`, `calculateEnquiryTotalPaise` (`lib/pricing.ts`), `generateOrderCode` (`lib/order-code.ts`)
- Produces:
  - `ShopRepository`: `getShopBySlug(slug)`, `listProducts(slug)`, `getCopy(slug)`
  - `OrderRepository`: `listOrders(slug)`, `getOrderByCode(slug, code)`, `createOrder(slug, input)`, `updateOrderStatus(slug, orderId, status)`, `updateOrderPayment(slug, orderId, paymentStatus, paidPaise)`, `listEnquiries(slug)`, `createEnquiry(slug, input)`, `saveQuote(slug, enquiryId, quote)`, `convertEnquiryToOrder(slug, enquiryId, overrides?)`, `getSettings(slug)`, `setTakingOrders(slug, takingOrders)`, `subscribe(slug, cb)`
  - `computeProofMetrics(orders: Order[], enquiries: Enquiry[]): { confirmedCount: number; pendingNewCount: number; bookedPaise: number; collectedPaise: number; enquiryCount: number; wonEnquiryCount: number; conversionPct: number }`

- [ ] **Step 1: Write failing tests for cross-shop isolation, enquiry conversion, and proof metrics**

```ts
// tests/repo-and-proof.test.ts
// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { createDemoOrderRepository } from '@/lib/repo/demo';
import { computeProofMetrics } from '@/lib/proof';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

describe('demo OrderRepository isolation and proof tracking', () => {
  beforeEach(() => localStorage.clear());

  it('isolates orders and enquiries strictly by shopSlug', async () => {
    const repo = createDemoOrderRepository();
    const simple = products.find((p) => p.orderStyle === 'simple')!;
    await repo.createOrder('eroor-demo', {
      customerName: 'Anu', whatsapp: '9876543210', method: 'pickup',
      fulfilDate: '2026-12-10', slotId: config.slots[0].id,
      lines: [{ type: 'simple', productId: simple.id, qty: 1, pricePaise: 0 }],
    });

    expect(await repo.listOrders('eroor-demo')).toHaveLength(1);
    expect(await repo.listOrders('other-shop')).toHaveLength(0);
  });

  it('excludes unconfirmed new orders from Confirmed ₹ and converts enquiries cleanly', async () => {
    const repo = createDemoOrderRepository();
    const simple = products.find((p) => p.orderStyle === 'simple')!;
    const newOrder = await repo.createOrder('eroor-demo', {
      customerName: 'Unconfirmed', whatsapp: '9876543210', method: 'pickup',
      fulfilDate: '2026-12-10', slotId: config.slots[0].id,
      lines: [{ type: 'simple', productId: simple.id, qty: 1, pricePaise: 0 }],
    });

    let metrics = computeProofMetrics(await repo.listOrders('eroor-demo'), []);
    expect(metrics.confirmedCount).toBe(0);
    expect(metrics.bookedPaise).toBe(0);

    const enq = await repo.createEnquiry('eroor-demo', {
      occasion: 'Birthday', neededDate: '2026-12-12', weightKg: 2,
      flavour: 'Chocolate Truffle', eggless: true, notes: 'Gold drip',
      photoUrls: [], method: 'delivery', zone: config.deliveryZones[0].id,
      customerName: 'Dev', whatsapp: '9876543211',
    });
    await repo.saveQuote('eroor-demo', enq.id, { quotePaise: 240000, depositPaise: 100000, quoteNote: 'Includes topper' });
    const converted = await repo.convertEnquiryToOrder('eroor-demo', enq.id);

    expect(converted.status).toBe('confirmed');
    expect(converted.totalPaise).toBe(240000 + config.deliveryZones[0].feePaise);

    await repo.updateOrderPayment('eroor-demo', converted.id, 'deposit_paid', 100000);
    metrics = computeProofMetrics(await repo.listOrders('eroor-demo'), await repo.listEnquiries('eroor-demo'));
    expect(metrics.confirmedCount).toBe(1);
    expect(metrics.pendingNewCount).toBe(1);
    expect(metrics.bookedPaise).toBe(converted.totalPaise);
    expect(metrics.collectedPaise).toBe(100000);
    expect(metrics.conversionPct).toBe(100);
    expect(newOrder.status).toBe('new');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/repo-and-proof.test.ts`
Expected: FAIL with missing module errors.

- [ ] **Step 3: Implement `lib/repo/*` and `lib/proof.ts`**

Register `eroor-demo` in `DemoShopRepository`, enforce `recalculateOrderTotals` inside `createOrder`, wire `BroadcastChannel('platform-orders:<slug>')` + `window` `storage` listener in `subscribe`, and compute proof metrics cleanly in `lib/proof.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/repo-and-proof.test.ts && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/repo/ lib/proof.ts tests/repo-and-proof.test.ts && git commit -m "feat: add ShopRepository, DemoOrderRepository with cross-shop isolation, and proof metrics"
```

---

### Task 5: Multi-Shop Routing, Theme Provider & Storefront (`/s/[slug]`)

**Files:**
- Create: `middleware.ts`, `app/(platform)/page.tsx`, `app/s/[slug]/layout.tsx`, `app/s/[slug]/(site)/layout.tsx`, `app/s/[slug]/(site)/page.tsx`
- Create: `components/ui/ShapePlaceholder.tsx`, `components/ui/ToastStack.tsx`, `components/site/Header.tsx`, `components/site/Hero.tsx`, `components/site/OccasionTiles.tsx`, `components/site/SignatureGrid.tsx`, `components/site/DealsAndApps.tsx`, `components/site/Footer.tsx`
- Test: `tests/storefront-smoke.test.tsx`

**Interfaces:**
- Consumes: `ShopRepository` (`lib/repo/index.ts`), `resolveThemeTokens` (`lib/themes.ts`), `formatInr` (`lib/format.ts`)
- Produces: Storefront shell injecting CSS variables `--c-primary`, `--c-ink`, `--c-cream`, `--c-butter`, `--c-accent`, `--c-success`, responsive mobile-first landing page with occasion tiles linking to `/s/[slug]/menu?occasion=<id>` and custom cake CTA linking to `/s/[slug]/custom`.

- [ ] **Step 1: Write failing render test for storefront config-driven branding, occasion links, and FSSAI footer**

Write a Vitest + RTL test asserting `/s/eroor-demo` renders the shop name from config, displays the custom-cake enquiry CTA and occasion tiles (with href `/s/eroor-demo/menu?occasion=...`), renders `ShapePlaceholder` elements (no external stock images), and renders the FSSAI line from `config.fssai`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/storefront-smoke.test.tsx`
Expected: FAIL with missing components/routes.

- [ ] **Step 3: Implement `middleware.ts`, platform root page, shop theme layout, and storefront components**

- `middleware.ts`: supports `?shop=<slug>` redirect to `/s/<slug>` cleanly while leaving `/s/[slug]` direct paths untouched.
- `app/(platform)/page.tsx`: concise `{PLATFORM}` overview page with direct link to `/s/eroor-demo` and `/s/eroor-demo/kitchen`.
- `app/s/[slug]/layout.tsx`: resolves shop via `ShopRepository.getShopBySlug(slug)` (calls `notFound()` if missing), loads Google Fonts via `next/font`, and applies CSS custom properties on the shop wrapper.
- Storefront sections (`Header`, `Hero`, `OccasionTiles`, `SignatureGrid`, `DealsAndApps`, `Footer`): keep every component ≤ 200 lines, use lightweight CSS hover/reveal transitions only, and show "Taking orders paused" banner when `settings.takingOrders === false`.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/storefront-smoke.test.tsx && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add middleware.ts app/ components/site/ components/ui/ tests/storefront-smoke.test.tsx && git commit -m "feat: add multi-shop routing, theme injection, and Eroor demo storefront"
```

---

### Task 6: Zustand Tray Store, `/menu` Page, 4 Order Styles & `BoxBuilder`

**Files:**
- Create: `lib/tray-store.ts`
- Create: `app/s/[slug]/(site)/menu/page.tsx`
- Create: `components/menu/MenuClient.tsx`, `components/menu/ProductCard.tsx`, `components/menu/ProductSheet.tsx`, `components/menu/BoxBuilder.tsx`, `components/menu/TrayPanel.tsx`, `components/menu/MobileTrayBar.tsx`, `components/menu/LeadTimeNote.tsx`
- Test: `tests/tray-and-menu.test.tsx`

**Interfaces:**
- Consumes: `ShopConfig`, `Product`, `TrayLine` (`lib/types.ts`), `calculateEarliestDates` (`lib/lead-time.ts`), `calculateOptionLineUnitPaise` (`lib/pricing.ts`)
- Produces:
  - `useTrayStore(slug)` (`lines`, `openBox`, `addSimple`, `setSimpleQty`, `addOptionsLine`, `startBox`, `addToBox`, `removeBoxSlot`, `fillBoxWith`, `commitBox`, `clearTray`, `canCheckout(): { ok: boolean; reason?: string }`)

- [ ] **Step 1: Write failing tests for unfinished box blocking, 4 order styles, and `TrayStore` persistence per slug**

```ts
// tests/tray-and-menu.test.tsx
// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { getTrayApi } from '@/lib/tray-store';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

describe('TrayStore box validation and multi-shop keys', () => {
  beforeEach(() => localStorage.clear());

  it('blocks checkout while a box is partially filled and allows once full', () => {
    const store = getTrayApi('eroor-demo');
    const boxDef = config.boxes[0];
    const boxProd = products.find((p) => p.boxGroup === boxDef.group)!;

    store.startBox(boxDef.id, boxDef.sizes[0].size);
    store.addToBox(boxProd.id);
    expect(store.canCheckout().ok).toBe(false);
    expect(store.canCheckout().reason).toContain('more');

    store.fillBoxWith(boxProd.id, boxDef.sizes[0].size);
    store.commitBox(boxDef.sizes[0].pricePaise);
    expect(store.canCheckout().ok).toBe(true);
    expect(localStorage.getItem('tray:eroor-demo')).toBeTruthy();
    expect(localStorage.getItem('tray:other-shop')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/tray-and-menu.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `lib/tray-store.ts` and `/menu` UI components**

- Category tabs + occasion chip filter (pre-reads `?occasion=` / `?box=` / `?size=` query params) + `Eggless` / `Veg` / `Same day` quick filters.
- `ProductCard`: renders neutral `ShapePlaceholder`, Egg/Eggless + Veg/Non-veg badges, lead-time pill if `> 24h`, and order-style-specific CTA (`Add` stepper / `Choose` / `Add to box` / `Enquire`).
- `ProductSheet`: options UI with live price + live text preview on cake illustration + optional design photo data URL.
- `BoxBuilder`: size selector, `SlotGrid` (`circle` / `square` per `slotShape`), item picker, "Fill box with this" shortcut, "x of N" progress.
- `TrayPanel` (desktop) + `MobileTrayBar` (375 px sticky bottom bar + review sheet) with `LeadTimeNote` and delivery minimum hint.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/tray-and-menu.test.tsx && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/tray-store.ts app/s/\[slug\]/\(site\)/menu/ components/menu/ tests/tray-and-menu.test.tsx && git commit -m "feat: add shared tray store, menu filters, 4 order styles, and BoxBuilder"
```

---

### Task 7: 3-Step No-Account Checkout & `/order/[code]` UPI Status Page

**Files:**
- Create: `components/checkout/CheckoutModal.tsx`, `components/checkout/StepHow.tsx`, `components/checkout/StepWho.tsx`, `components/checkout/StepReview.tsx`, `components/checkout/SuccessView.tsx`
- Create: `app/s/[slug]/(site)/order/[code]/page.tsx`
- Test: `tests/checkout-flow.test.tsx`

**Interfaces:**
- Consumes: `useTrayStore`, `calculateEarliestDates`, `getSlotAvailability`, `OrderRepository`, `buildWhatsAppOrderUrl`, `buildUpiLink`
- Produces: Complete 3-step checkout saving order in repository before opening WhatsApp, plus `/s/[slug]/order/[code]` status & QR/UPI page.

- [ ] **Step 1: Write failing component test for 3-step checkout validation and order persistence before WhatsApp**

Test that:
1. Delivery option is disabled when tray subtotal `< minDeliveryOrderPaise` with shortfall shown.
2. Invalid `< 10` digit WhatsApp fails Step 2 validation.
3. Completing Step 3 calls `OrderRepository.createOrder`, clears tray, renders the generated `ED-XXXX` code, and provides both `wa.me` and `upi://pay` links.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/checkout-flow.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `CheckoutModal` steps, `SuccessView`, and `/order/[code]` page**

Render QR code for desktop on `/s/[slug]/order/[code]` using `qrcode` (`toDataURL`), and disable checkout submission cleanly if `settings.takingOrders === false`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/checkout-flow.test.tsx && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/checkout/ app/s/\[slug\]/\(site\)/order/ tests/checkout-flow.test.tsx && git commit -m "feat: add 3-step no-account checkout and /order/[code] UPI status page"
```

---

### Task 8: Custom Cake Enquiry Form (`/custom`) & Mobile-First Kitchen Board (`/kitchen`)

**Files:**
- Create: `lib/image-resize.ts`
- Create: `app/s/[slug]/(site)/custom/page.tsx`, `components/custom/EnquiryForm.tsx`, `components/custom/PhotoUpload.tsx`
- Create: `app/s/[slug]/kitchen/page.tsx`, `components/kitchen/KitchenShell.tsx`, `components/kitchen/OrderCard.tsx`, `components/kitchen/EnquiryCard.tsx`, `components/kitchen/QuoteForm.tsx`, `components/kitchen/ProofKpiStrip.tsx`
- Test: `tests/custom-and-kitchen.test.tsx`

**Interfaces:**
- Consumes: `OrderRepository`, `computeProofMetrics`, `buildWhatsAppEnquiryUrl`, `buildWhatsAppQuoteUrl`, `buildUpiLink`
- Produces: Client-resized photo upload helper (`resizeImageToDataUrl(file: File, maxDim?: number): Promise<string>`), `/s/[slug]/custom` page, and mobile-first `/s/[slug]/kitchen` Board + Enquiries + Simulate + Proof KPIs.

- [ ] **Step 1: Write failing tests for Enquiry submission and Kitchen Board `Quote -> Convert to Order -> Paid` updating `Confirmed ₹`**

Test that submitting `/custom` saves an enquiry with `neededDate >= today + customLeadDays`, and in `KitchenShell`, simulating/confirming orders and converting a quoted enquiry updates `Confirmed Orders`, `Confirmed ₹`, and `Paid ₹` live while keeping unconfirmed `new` orders excluded from `Confirmed ₹`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/custom-and-kitchen.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `lib/image-resize.ts`, `/custom`, and `/kitchen` components**

Keep `KitchenShell` crisp on a 375 px phone: top status bar with `Taking orders` toggle, `Board | Enquiries` segmented switcher, 2×2 `ProofKpiStrip`, `Today / Tomorrow / All` filter pills, `+ Simulate order` / `+ Simulate enquiry`, `QuoteForm` (with WhatsApp quote trigger), and 1-tap `Convert to Order` (optional quick slot/address picker, never blocking).

- [ ] **Step 4: Run full verification suite**

Run: `npm test && npm run typecheck && npm run lint && npm run build`
Expected: All tests PASS, 0 TypeScript/lint errors, production `next build` succeeds cleanly.

- [ ] **Step 5: Commit**

```bash
git add lib/image-resize.ts app/s/\[slug\]/\(site\)/custom/ app/s/\[slug\]/kitchen/ components/custom/ components/kitchen/ tests/custom-and-kitchen.test.tsx && git commit -m "feat: add custom cake enquiry form and mobile-first kitchen board with proof KPIs"
```

---

### Task 9: Final Demo Verification & `README.md`

**Files:**
- Create: `README.md`
- Create/Update: `CHANGELOG.md`

- [ ] **Step 1: Write `README.md` with local run steps, `< 1 day` onboarding guide, and Stage 1 vs Stage 2 env toggle (`NEXT_PUBLIC_DATA_MODE=demo|live`)**
- [ ] **Step 2: Run final checks across the full codebase**

Run: `npm run typecheck && npm run lint && npm test && npm run build`
Expected: Clean pass across all checks.

- [ ] **Step 3: Commit**

```bash
git add README.md CHANGELOG.md && git commit -m "docs: add README onboarding guide and Stage 1 changelog"
```
