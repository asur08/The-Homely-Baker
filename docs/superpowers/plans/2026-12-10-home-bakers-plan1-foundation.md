# Home Bakers — Plan 1: Demo Fixes + Live Order Foundation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the demo's two trust problems (Phase 0). Then build the shared-database layer, so a customer's order goes to a real database that the server has checked, instead of staying in the customer's browser.

**Architecture:**
- **Storage:** Supabase Postgres. Each table keeps a few indexed columns plus one `details` jsonb holding the existing TypeScript shapes, so `lib/types.ts` stays the single source of truth.
- **Customer writes:** they never touch tables directly. They POST to Next.js route handlers, which:
  1. re-check everything with the existing pricing, lead-time and slot rules
  2. insert through a locking SQL function, so two people can't take the last slot
- **Customer reads** use a token-checked SQL function.
- **Staff access** comes from row-level security (RLS).
- **The browser-only demo mode keeps working unchanged.**

**Tech Stack:**
- Next.js 15 App Router, TypeScript strict, Vitest
- `@supabase/supabase-js` 2.x
- `@electric-sql/pglite`: in-process Postgres for migration and RLS tests, no Docker needed
- `tsx`: for the seed script

**Spec:** `docs/superpowers/specs/2026-12-10-chat-first-home-bakers-design.md` (read §3 Phase 0, §3 Phase 1 items 1, 5, 6, 8, and §4)

## Global Constraints

- **Money:** integer paise only, in `*Paise` fields. Format only with `formatInr(paise)` from `lib/format.ts`.
- **Isolation:** every table row carries `shop_id`, and every query and policy is scoped by shop.
- **Time:** all dates, cut-offs and lead times use `Asia/Kolkata`. Use `toIstDateString` and `calculateEarliestDates` from `lib/lead-time.ts`. Never use the server's local date.
- **Placeholders:** never invent real shop names, phone numbers, UPI IDs or FSSAI numbers. Demo data uses clearly marked placeholders (`AGENTS.md` rule 1).
- **Secrets:** `SUPABASE_SERVICE_ROLE_KEY` is read only in server code (`lib/server/*`, `app/api/*`). It must never be imported by a file with `'use client'`, and never be prefixed `NEXT_PUBLIC_`.
- **Modes:** `NEXT_PUBLIC_DATA_MODE=demo` (the default) behaves exactly as today. `live` uses Supabase.
- **Verification gate for every task:** `npm test && npm run typecheck && npm run lint`, plus `npm run build` for tasks that touch `app/` or `components/`.
- **Commits:** every commit message ends with the two attribution lines this repo uses (`Co-Authored-By:` and `Claude-Session:`).

## Review Focus

1. **Order placed just after the 11:00 IST same-day cut-off.** The server must reject today's date, even when the server clock is in UTC. Tested in Task 4 (`rejects today after the IST cutoff`).
2. **Two customers take the last slot.** The second must get "slot full", not an overbooked kitchen. Tested in Task 6 (`place_order rejects when slot is at capacity`).
3. **A customer edits prices or line items in the browser.** Stored totals must come from the menu, not from the request. Tested in Task 7 (`ignores client prices`).
4. **Phone typed as `+91 98470-12345`, `098470 12345` or `919847012345`.** All three must be accepted as the same number. Tested in Task 3.
5. **Someone guesses an order code, or reuses one order's secret with another order's code.** The order page shows nothing. Tested in Task 5 (demo) and Task 6 (SQL function).

---

## File Structure

| File | Responsibility |
|---|---|
| `tenants/candy-demo/*` (renamed from `beurre-de-vanille`) | Placeholder candy-theme demo tenant |
| `lib/whatsapp.ts` (modify) | Honest photo wording in WhatsApp messages |
| `lib/repo/demo-storage.ts` (modify) | Friendly error when browser storage is full |
| `lib/phone.ts` (create) | One Indian mobile-number normaliser used everywhere |
| `lib/order-validation.ts` (create) | Pure server-side order checks returning canonical totals |
| `lib/order-code.ts` (modify) | Adds `generateAccessToken()` |
| `lib/order-links.ts` (create) | Builds customer order-status links with the token |
| `supabase/migrations/0001_core.sql` (create) | Tables, indexes, RLS policies, `place_order` and `get_order_for_customer` functions |
| `tests/db/pglite-harness.ts` (create) | Loads migrations into PGlite with stubbed Supabase roles and `auth.uid()` |
| `lib/repo/supabase-mappers.ts` (create) | Row ↔ domain conversion |
| `lib/repo/supabase.ts` (create) | Live `ShopRepository` + `OrderRepository` |
| `lib/server/create-order.ts`, `lib/server/create-enquiry.ts` (create) | Request handling logic with injected dependencies |
| `lib/server/supabase-admin.ts` (create) | Service-role client and real dependency wiring |
| `app/api/shops/[slug]/orders/route.ts`, `.../enquiries/route.ts` (create) | Thin route handlers |
| `lib/repo/index.ts` (modify) | `live` mode returns the Supabase repositories |
| `scripts/seed-tenants.ts` (create) | Loads the demo tenant files into a Supabase project |

---

### Task 1: Replace the real-bakery demo with a placeholder tenant (audit finding 2)

> **Gate:** before starting, the product owner must confirm whether Beurre de Vanille gave written permission.
> - **Permission given:** do not rename anything. Instead add `tenants/beurre-de-vanille/CONSENT.md` with who agreed, when, and what may be shown, then commit and skip to Task 2.
> - **No permission:** do the steps below.

**Files:**
- Rename: `tenants/beurre-de-vanille/` → `tenants/candy-demo/`
- Delete: `public/tenants/beurre-de-vanille/` (all images)
- Modify:
  - `lib/repo/demo-shop.ts`
  - `app/(platform)/page.tsx`
  - `tests/storefront-smoke.test.tsx`
  - `tests/motion-and-visual.test.tsx`
  - `tests/offers-and-feedback.test.tsx`
  - `tests/themes-and-schema.test.ts`
- Test: `tests/themes-and-schema.test.ts`

**Interfaces:**
- Produces: the demo tenant slug `candy-demo`, with order prefix `CD`.

- [ ] **Step 1: Write the failing test** in `tests/themes-and-schema.test.ts`:

```ts
it('candy-demo uses only placeholder identity data', async () => {
  const shop = await createDemoShopRepository().getShopBySlug('candy-demo');
  expect(shop?.name).toMatch(/demo/i);
  expect(shop?.orderPrefix).toBe('CD');
  expect(shop?.whatsapp).toBe('919000000002');
  expect(shop?.googleRating).toBeUndefined();
  expect(shop?.instagramUrl).toBeUndefined();
  const products = await createDemoShopRepository().listProducts('candy-demo');
  expect(products.every((p) => p.image === undefined)).toBe(true);
  expect(await createDemoShopRepository().getShopBySlug('beurre-de-vanille')).toBeNull();
});
```

- [ ] **Step 2: Run it.** `npx vitest run tests/themes-and-schema.test.ts`. Expected: FAIL (`candy-demo` is null).

- [ ] **Step 3: Rename the tenant and replace its identity fields:**
  - `slug: 'candy-demo'`
  - `id: 'shop-candy-demo'`
  - `name: 'Candy Crumb Studio (Demo)'`
  - `monogram: 'CC'`
  - `orderPrefix: 'CD'`
  - `whatsapp: '919000000002'`
  - `upiId: 'candycrumb.demo@upi'`
  - `upiName: 'Candy Crumb Studio (Demo)'`
  - `address: 'Demo Plot 7, Near Eroor South Junction, Tripunithura, Kochi 682306'`
  - `instagram: '@candycrumb.demo'`
  - `mapsUrl` and `googleReviewUrl` → `https://maps.google.com/?q=Eroor+South+Kochi`

  Then:
  - Remove `googleRating`, `instagramUrl` and `since`.
  - Remove every `image:` field from `products.ts`, and `heroImage` if present.
  - Rename shop-specific product names that copy the real bakery's menu wording to generic names (for example "Milo Biscoff Cheesecake" → "Malt Biscuit Cheesecake").
  - Update the `TENANTS` key in `lib/repo/demo-shop.ts`, the links and labels in `app/(platform)/page.tsx`, and the slug in the four test files.
  - Delete `public/tenants/beurre-de-vanille/`.

- [ ] **Step 4: Run all checks.** `npm test && npm run typecheck && npm run lint && npm run build`. Expected: all PASS, and `grep -ri "beurre\|apollo pharmacy\|9995098302" --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=docs .` prints nothing.

- [ ] **Step 5: Commit:** `git commit -m "fix: replace real-bakery demo tenant with placeholder candy-demo"`

---

### Task 2: Honest photo wording and a friendly "storage full" error (audit finding 5)

**Files:**
- Modify: `lib/whatsapp.ts:26-27` (photo choice text) and `buildWhatsAppEnquiryUrl`
- Modify: `lib/repo/demo-storage.ts:27` (`writeStorage`)
- Test: `tests/pricing-and-links.test.ts`, `tests/repo-and-proof.test.ts`

**Interfaces:**
- Produces: `writeStorage` throws `Error('Your browser storage is full. Remove a photo or try a smaller one.')` when `setItem` throws a `QuotaExceededError` (`DOMException` with `name === 'QuotaExceededError'`). Any other error is re-thrown unchanged.

- [ ] **Step 1: Write the failing tests.**
  - `order message never claims a photo was attached`: build an options line with `photo: 'data:image/jpeg;base64,AAA'`. Then `decodeURIComponent(buildWhatsAppOrderUrl(...))`:
    - does **not** contain `attached`
    - **does** contain `Reference photo: I'll share it in this chat`
  - `enquiry message mentions reference photos`: an enquiry with `photoUrls: ['a','b']`. The decoded text contains `Reference photos (2): I'll share them in this chat`. With `photoUrls: []`, it doesn't contain `Reference photo`.
  - `writeStorage reports a full browser storage clearly` (jsdom): `vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); })`. Then `expect(() => writeStorage('k', 1)).toThrow('Your browser storage is full. Remove a photo or try a smaller one.')`.

- [ ] **Step 2: Run them.** `npx vitest run tests/pricing-and-links.test.ts tests/repo-and-proof.test.ts`. Expected: the 3 new tests FAIL.

- [ ] **Step 3: Implement the exact copy above** in `formatOptionChoices` (photo branch) and `buildWhatsAppEnquiryUrl` (add the line after `Notes`, only when `photoUrls.length > 0`). Add the try/catch in `writeStorage`.

- [ ] **Step 4: Run the full verification gate.** Expected: PASS.

- [ ] **Step 5: Commit:** `git commit -m "fix: stop claiming photos were attached; friendly storage-full error"`

---

### Task 3: One phone-number normaliser (audit finding 8)

**Files:**
- Create: `lib/phone.ts`
- Modify:
  - `lib/tray-format.ts:71`: re-export from `lib/phone.ts` so existing imports keep working
  - `lib/whatsapp.ts:5`: `normalizeWhatsAppPhone` uses it
- Test: `tests/phone.test.ts`

**Interfaces:**
- Produces:
  - `normalizeIndianPhone(raw: string): string`: returns the 10-digit local number when recognisable, otherwise the digits as typed (so the schema check reports the error)
  - `toWhatsAppNumber(raw: string): string`: returns `91` + 10 digits for an Indian mobile, otherwise the digits unchanged

- [ ] **Step 1: Write the failing test `normalizes common Indian formats`:**

```ts
for (const raw of ['9847012345', '+91 98470-12345', '098470 12345', '919847012345', ' 98470 12345 ']) {
  expect(normalizeIndianPhone(raw)).toBe('9847012345');
}
expect(normalizeIndianPhone('12345')).toBe('12345');
expect(toWhatsAppNumber('098470 12345')).toBe('919847012345');
expect(toWhatsAppNumber('919000000001')).toBe('919000000001');
```

- [ ] **Step 2: Run it.** `npx vitest run tests/phone.test.ts`. Expected: FAIL (module missing).

- [ ] **Step 3: Implement.** Keep digits only. Then drop a leading `91` when there are 12 digits, or a leading `0` when there are 11. Wire up the two call sites.

- [ ] **Step 4: Run the full verification gate.** Expected: PASS, and the existing checkout tests still pass.

- [ ] **Step 5: Commit:** `git commit -m "fix: accept 0- and 91-prefixed Indian mobile numbers"`

---

### Task 4: Pure server-side order checks

**Files:**
- Create: `lib/order-validation.ts`
- Test: `tests/order-validation.test.ts`

**Interfaces:**
- Consumes:
  - `recalculateOrderTotals` from `lib/pricing.ts`
  - `calculateEarliestDates` from `lib/lead-time.ts`
  - `getSlotAvailability` from `lib/slots.ts`
  - `CreateOrderInput` from `lib/repo/types.ts`
- Produces:

```ts
export type OrderRejectionCode =
  | 'empty_tray' | 'paused' | 'invalid_items' | 'below_delivery_minimum'
  | 'date_unavailable' | 'slot_unavailable' | 'daily_limit';
export class OrderRejection extends Error {
  constructor(public readonly code: OrderRejectionCode, message: string);
}
export interface OrderValidationContext {
  config: ShopConfig;
  products: Product[];
  settings: ShopSettings;
  /** Non-cancelled and cancelled orders of this shop for input.fulfilDate (others are ignored). */
  existingOrders: Order[];
  now: Date;
}
export function validateOrderRequest(
  ctx: OrderValidationContext,
  input: CreateOrderInput,
): { lines: TrayLine[]; subtotalPaise: number; deliveryPaise: number; totalPaise: number };
```

The checks run in this order, and the first failure throws:
1. `empty_tray`
2. `paused`
3. `invalid_items` (wraps any error from `recalculateOrderTotals`)
4. `below_delivery_minimum` (`method === 'delivery'` and canonical subtotal < `config.minDeliveryOrderPaise`)
5. `date_unavailable` (the date is not an enabled day in `calculateEarliestDates({ config, products, lines, now })`)
6. `slot_unavailable` (`slotId` null, unknown, or `full` in `getSlotAvailability`)
7. `daily_limit`: for each product with `dailyLimit`, the sum of its qty across non-cancelled `existingOrders` on that date (including box items) + this order's qty must be ≤ `dailyLimit`.

Each `message` is customer-facing plain English, for example `"Sorry, only 1 more Wheat Cinnamon Rolls can be ordered for that day."`.

- [ ] **Step 1: Write the failing tests.** Use the `eroor-demo` tenant (`config`, `products`) and `now = new Date('2026-12-15T04:30:00Z')`, which is Tuesday 10:00 IST (Monday is closed and the cut-off is 11:00). Base input: 2 × `wheat-cinnamon-rolls-4`, pickup, `fulfilDate: '2026-12-16'`, `slotId: 'afternoon'`. Add a test helper `orderOn(date, slotId, lines, status = 'new')` that builds a minimal `Order`. Tests:
  - `accepts a valid pickup order and returns canonical totals`: `subtotalPaise === 76000`, `deliveryPaise === 0`, `totalPaise === 76000`
  - `ignores client line prices`: set the line's `pricePaise: 1`, and `subtotalPaise` is still `76000`
  - `rejects when the shop is paused` → code `paused`
  - `rejects delivery below the minimum`: 1 roll, `method: 'delivery'`, `zone: 'eroor-tripunithura'` → `below_delivery_minimum`
  - `rejects a closed day`: `fulfilDate: '2026-12-21'` → `date_unavailable`
  - `rejects today after the IST cutoff`: `now = new Date('2026-12-15T05:31:00Z')`, `fulfilDate: '2026-12-15'` → `date_unavailable`
  - `rejects a full slot`: 8 existing `orderOn('2026-12-16','morning', …)` and `slotId: 'morning'` → `slot_unavailable`. With one of them `cancelled`, the order is accepted.
  - `enforces dailyLimit`: existing orders with 17 rolls on `2026-12-16`. New qty 2 → `daily_limit`. New qty 1 → accepted.
  - `rejects unknown products` → `invalid_items`

- [ ] **Step 2: Run them.** `npx vitest run tests/order-validation.test.ts`. Expected: FAIL (module missing).

- [ ] **Step 3: Implement `validateOrderRequest`** as specified above.

- [ ] **Step 4: Run the full verification gate.** Expected: PASS.

- [ ] **Step 5: Commit:** `git commit -m "feat: add server-side order validation"`

---

### Task 5: Secret order links

**Files:**
- Modify:
  - `lib/order-code.ts` (add `generateAccessToken`)
  - `lib/types.ts` (`Order.accessToken: string`)
  - `lib/repo/types.ts` (`getOrderByCode(slug, code, accessToken?)`)
  - `lib/repo/demo.ts` (set the token in `createOrder` and `convertEnquiryToOrder`; check it in `getOrderByCode`)
  - `components/checkout/SuccessView.tsx:66`
  - `components/order/OrderStatusClient.tsx:48`
  - `app/s/[slug]/(site)/order/[code]/page.tsx` (read `searchParams.k`)
  - `components/kitchen/OrderCardActions.tsx:111`
  - `components/kitchen/EnquiryCard.tsx:128`
  - `components/kitchen/FeedbackListView.tsx:123` (staff links keep working without a token, via the helper)
- Create: `lib/order-links.ts`
- Test: `tests/repo-and-proof.test.ts`, `tests/order-links.test.ts`

**Interfaces:**
- Produces:
  - `generateAccessToken(): string`: 32 characters of base64url from 24 bytes of `crypto.getRandomValues`
  - `orderStatusPath(shopSlug: string, order: Pick<Order, 'code' | 'accessToken'>): string`, which returns ``/s/${shopSlug}/order/${code}?k=${accessToken}``
  - `OrderRepository.getOrderByCode(slug: string, code: string, accessToken?: string): Promise<Order | null>`. When `accessToken` is given, it must equal `order.accessToken`, otherwise the result is `null`. When it's omitted, this is a staff lookup.

- [ ] **Step 1: Write the failing tests.**
  - `generateAccessToken returns 32 url-safe chars and differs each call`: matches `/^[A-Za-z0-9_-]{32}$/`, and two calls differ.
  - `orderStatusPath includes the token`: `orderStatusPath('eroor-demo', { code: 'ED-4F88', accessToken: 'abc' })` → `'/s/eroor-demo/order/ED-4F88?k=abc'`.
  - `demo getOrderByCode requires the matching token`: create an order, then:
    - with `order.accessToken` → found
    - with `'wrong'` → `null`
    - create a second order and use the first order's token with the second order's code → `null`
    - no token → found

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** The customer page passes `searchParams.k`. If `k` is missing, the customer page shows the existing "Order … not found" state. Every place that builds an order link uses `orderStatusPath`.

- [ ] **Step 4: Run the full verification gate including `npm run build`.** Expected: PASS.

- [ ] **Step 5: Commit:** `git commit -m "feat: require a secret token on customer order links"`

---

### Task 6: Database schema, security rules and SQL functions

**Files:**
- Create:
  - `supabase/migrations/0001_core.sql`
  - `supabase/config.toml` (from `npx supabase init`, project id `platform-dev`)
  - `tests/db/pglite-harness.ts`
- Modify: `package.json` (devDependencies `@electric-sql/pglite`, `supabase`)
- Test: `tests/db-schema.test.ts`

**Interfaces:**
- Produces these tables (all `id uuid primary key default gen_random_uuid()` unless stated, and all with `created_at timestamptz default now()`):

| Table | Columns |
|---|---|
| `shops` | `slug text unique not null`, `custom_domain text unique`, `plan text not null default 'free' check (plan in ('free','baker','pro'))`, `config jsonb not null`, `copy jsonb not null`, `active boolean not null default true` |
| `products` | `shop_id uuid references shops on delete cascade`, `product_id text not null`, `details jsonb not null`, `active boolean not null default true`, `sort int not null default 0`, `unique (shop_id, product_id)` |
| `staff` | `shop_id uuid references shops on delete cascade`, `user_id uuid not null`, `role text not null default 'owner'`, `primary key (shop_id, user_id)` (no `id`) |
| `shop_settings` | `shop_id uuid primary key references shops on delete cascade`, `taking_orders boolean not null default true`, `chime boolean not null default true` |
| `orders` | `shop_id uuid not null references shops on delete cascade`, `code text not null`, `access_token text not null`, `status text not null`, `payment_status text not null`, `paid_paise int not null default 0`, `deposit_paise int not null default 0`, `fulfil_date date not null`, `slot_id text`, `subtotal_paise int not null`, `delivery_paise int not null`, `total_paise int not null`, `source text not null`, `details jsonb not null` (customer fields, lines, note, address, timestamps), `unique (shop_id, code)`, index `(shop_id, fulfil_date)` |
| `enquiries` | `shop_id`, `status text not null`, `needed_date date not null`, `quote_paise int`, `deposit_paise int`, `order_id uuid references orders`, `details jsonb not null` |
| `offers` | `shop_id`, `offer_id text not null`, `active boolean not null`, `details jsonb not null`, `unique (shop_id, offer_id)` |
| `feedback` | `shop_id`, `order_id uuid references orders`, `order_code text not null`, `details jsonb not null`, `unique (shop_id, order_code)` |

- Function `is_shop_staff(p_shop_id uuid) returns boolean`: `security definer`, `stable`, and true when a `staff` row matches `auth.uid()`.
- **RLS on every table:**
  - `shops`, `products` and active `offers`: `select` for `anon, authenticated` when `active`. All writes only for staff of that shop.
  - `orders`, `enquiries`, `shop_settings` and `feedback`: `select`/`update` only when `is_shop_staff(shop_id)`.
  - No `insert` policy for `anon`. Inserts come from the server's service role only.
  - `shop_settings`: `select` is also allowed for `anon` (the storefront must know about pauses).
- Function `place_order(p_shop_id uuid, p_order jsonb, p_slot_capacity int) returns uuid`: `security definer`, executable by `service_role` only. Body:

```sql
perform 1 from shops where id = p_shop_id for update;  -- serialise orders per shop
if p_order->>'slotId' is not null and (
  select count(*) from orders
  where shop_id = p_shop_id and fulfil_date = (p_order->>'fulfilDate')::date
    and slot_id = p_order->>'slotId' and status <> 'cancelled'
) >= p_slot_capacity then
  raise exception 'slot_full' using errcode = 'P0001';
end if;
insert into orders (...) values (...) returning id into v_id;  -- columns mapped from p_order keys
return v_id;
```

- Function `get_order_for_customer(p_slug text, p_code text, p_token text) returns jsonb`: `security definer`, executable by `anon, authenticated`. Returns the order row as jsonb (columns + `details`), or `null` unless slug, code (case-insensitive) **and** token all match.
- Harness:
  - `createTestDb(): Promise<PGlite>` creates roles `anon`, `authenticated` and `service_role`, the schema `auth`, and `auth.uid()` returning `nullif(current_setting('request.jwt.claim.sub', true), '')::uuid`. It then runs every file in `supabase/migrations/` in name order.
  - `withRole(db, role: 'anon'|'authenticated'|'service_role', userId: string | null, fn: (tx) => Promise<T>): Promise<T>` runs `fn` inside a transaction after `set local role` and `set_config('request.jwt.claim.sub', userId ?? '', true)`.

- [ ] **Step 1: Write the failing tests** in `tests/db-schema.test.ts`. Seed two shops (A and B), one staff user for A, and one order each, as superuser. Tests:
  - `anon can read active shops and products but not orders`
  - `staff of shop A sees only shop A orders`: count is 1, and B's order id is not returned
  - `anon cannot insert orders`: the insert as `anon` rejects
  - `place_order inserts and returns an id` (as `service_role`)
  - `place_order rejects when slot is at capacity`: with capacity 1, the second call for the same date and slot rejects with `slot_full`. A cancelled order doesn't count.
  - `get_order_for_customer needs slug, code and token`: correct values → jsonb with `code`. Wrong token → `null`. Shop B's slug with A's code and token → `null`. Lowercase code → found.

- [ ] **Step 2: Run them.** `npx vitest run tests/db-schema.test.ts`. Expected: FAIL (migration missing).

- [ ] **Step 3: Write `0001_core.sql` and the harness** exactly as specified above.

- [ ] **Step 4: Run them, then the full verification gate.** Expected: PASS. If the Supabase CLI and Docker are available, also run `npx supabase start && npx supabase db reset`. Expected: the migration applies without errors (optional, manual).

- [ ] **Step 5: Commit:** `git commit -m "feat: add Supabase schema with per-shop RLS and safe order functions"`

---

### Task 7: Server order and enquiry handlers

**Files:**
- Create:
  - `lib/server/create-order.ts`
  - `lib/server/create-enquiry.ts`
  - `lib/server/supabase-admin.ts`
  - `lib/repo/supabase-mappers.ts` (the full mapper file; its interface is listed under Task 8)
  - `app/api/shops/[slug]/orders/route.ts`
  - `app/api/shops/[slug]/enquiries/route.ts`
- Modify: `package.json` (dependency `@supabase/supabase-js`)
- Test: `tests/server-handlers.test.ts`, `tests/supabase-mappers.test.ts`

**Interfaces:**
- Consumes:
  - `validateOrderRequest` and `OrderRejection` (Task 4)
  - `generateOrderCode` and `generateAccessToken` (Task 5)
  - `CheckoutInputSchema` and `EnquiryInputSchema` from `lib/schemas.ts`
  - `normalizeIndianPhone` (Task 3)
- Produces:

```ts
export interface ShopBundle { id: string; config: ShopConfig; products: Product[] }
export interface OrderDeps {
  getShop(slug: string): Promise<ShopBundle | null>;
  getSettings(shopId: string, slug: string): Promise<ShopSettings>;
  listOrdersForDate(shopId: string, slug: string, date: string): Promise<Order[]>;
  /** Calls place_order; throws OrderRejection('slot_unavailable', …) on 'slot_full'. */
  placeOrder(shopId: string, order: Order, slotCapacity: number): Promise<void>;
  now(): Date;
}
export interface HandlerResult { status: number; body: unknown }
export function handleCreateOrder(deps: OrderDeps, slug: string, body: unknown): Promise<HandlerResult>;

export interface EnquiryDeps {
  getShop(slug: string): Promise<ShopBundle | null>;
  getSettings(shopId: string, slug: string): Promise<ShopSettings>;
  insertEnquiry(shopId: string, enquiry: Enquiry): Promise<void>;
  now(): Date;
}
export function handleCreateEnquiry(deps: EnquiryDeps, slug: string, body: unknown): Promise<HandlerResult>;
export function createAdminDeps(): OrderDeps & EnquiryDeps; // in supabase-admin.ts, reads SUPABASE_SERVICE_ROLE_KEY
```

- **Responses:**
  - `201 { order }` (including `accessToken`) or `201 { enquiry }`
  - `400 { code: 'bad_request', message }` when the schema check fails
  - `404 { code: 'unknown_shop' }`
  - `422 { code, message }` for an `OrderRejection`
- **Order code conflicts:** on a unique-violation for `code`, retry with a new code up to 3 times.
- **Enquiry rules:** reject `paused`. Reject `neededDate < addDaysToDateString(toIstDateString(now), config.customLeadDays)` with `date_unavailable`.
- **Route files** only parse JSON, call the handler with `createAdminDeps()`, and return `NextResponse.json(body, { status })`.

- [ ] **Step 1: Write the failing tests.** First, the three mapper tests listed under Task 8 Step 1 (`order row round-trips`, `enquiry row round-trips`, `shopFromRow rejects invalid config`) go in `tests/supabase-mappers.test.ts`. Then the handler tests, with in-memory fake deps built on the `eroor-demo` tenant and the same `now` as Task 4:
  - `creates an order with canonical totals and a token`: status 201, `body.order.totalPaise === 76000`, `body.order.accessToken` has 32 characters, and `placeOrder` was called once with `slotCapacity === 10` (afternoon)
  - `ignores client prices`: lines with `pricePaise: 1` → stored `subtotalPaise === 76000`
  - `normalizes the phone`: `whatsapp: '098470 12345'` → stored `whatsapp === '9847012345'`
  - `returns 422 with the rejection code`: a paused shop → `{ status: 422, body: { code: 'paused' } }`
  - `maps a slot race to slot_unavailable`: fake `placeOrder` throws `OrderRejection('slot_unavailable', …)` → 422 `slot_unavailable`
  - `returns 400 for malformed input` and `404 for unknown shop`
  - `enquiry needs customLeadDays notice`: `neededDate: '2026-12-17'` (2 days) → 422 `date_unavailable`; `'2026-12-18'` → 201

- [ ] **Step 2: Run them.** `npx vitest run tests/server-handlers.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `lib/repo/supabase-mappers.ts`, the handlers, `createAdminDeps` and the two route files** as specified above. `placeOrder` maps `Order` → `p_order` jsonb with `orderToRow`. `insertEnquiry` uses `enquiryToRow`.

- [ ] **Step 4: Run the full verification gate including `npm run build`.** Expected: PASS.

- [ ] **Step 5: Commit:** `git commit -m "feat: add server-checked order and enquiry endpoints"`

---

### Task 8: Live repositories and the mode switch

**Files:**
- Create:
  - `lib/repo/supabase.ts`
  - `lib/supabase-client.ts` (browser/server anon client from `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
  - `scripts/seed-tenants.ts`
  - `.env.example`
- Modify:
  - `lib/repo/index.ts`
  - `lib/repo/types.ts` (add `getShopByDomain(host: string): Promise<ShopConfig | null>` to `ShopRepository`, and implement it in `lib/repo/demo-shop.ts` returning `null`)
  - `package.json` (devDependency `tsx`, script `"seed": "tsx scripts/seed-tenants.ts"`)
  - `README.md` (live-mode setup section)
- Test: `tests/repo-and-proof.test.ts`

**Interfaces:**
- Consumes: the tables and functions from Task 6, and the endpoints and mapper file from Task 7.
- Produces (the mapper signatures are listed here for reference; Task 7 creates them):

```ts
// supabase-mappers.ts (created in Task 7)
export function shopFromRow(row: { config: unknown }): ShopConfig;         // ShopConfigSchema.parse
export function productFromRow(row: { details: unknown }): Product;        // ProductSchema.parse
export function orderFromRow(row: OrderRow, shopSlug: string): Order;
export function orderToRow(order: Order): Record<string, unknown>;         // the p_order jsonb / insert shape
export function enquiryFromRow(row: EnquiryRow, shopSlug: string): Enquiry;
export function enquiryToRow(enquiry: Enquiry): Record<string, unknown>;
// supabase.ts
export function createSupabaseShopRepository(client: SupabaseClient): ShopRepository;
export function createSupabaseOrderRepository(client: SupabaseClient): OrderRepository;
```

- **Live `OrderRepository` behaviour:**
  - `createOrder` and `createEnquiry` POST to `/api/shops/${slug}/orders` (or `/enquiries`). A non-2xx response throws `new Error(body.message)`.
  - `getOrderByCode(slug, code, token)` with a token calls `rpc('get_order_for_customer')`. Without a token, it does a staff query (RLS applies).
  - Staff methods (status, payment, quotes, offers, settings, feedback, convert) use the table API under RLS. Each must also reject `paidPaise > totalPaise` in `updateOrderPayment` (audit S7).
  - `subscribe` uses a Realtime channel on `orders` and `enquiries` filtered by `shop_id`, and returns an unsubscribe function.
- **`lib/repo/index.ts`:** `live` mode requires `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. If they're missing, throw `Error('Live mode needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY. See .env.example.')`.
- **Seed script:** upserts every tenant in `lib/repo/demo-shop.ts` (shop, products, `shop_settings`, default offers) using `SUPABASE_SERVICE_ROLE_KEY`. Running it twice is safe (it upserts on `slug` and on `(shop_id, product_id)`).

- [ ] **Step 1: Write the failing test.** (The mapper tests below belong to Task 7. They're listed here so the mapper's contract sits in one place.)
  - *(Task 7)* `order row round-trips`: `orderFromRow(orderToRow(order) as OrderRow, 'eroor-demo')` deep-equals `order` for one order with box, options and simple lines, a delivery zone and a deposit.
  - *(Task 7)* `enquiry row round-trips`: the same for an enquiry with `quotePaise` and `photoUrls`.
  - *(Task 7)* `shopFromRow rejects invalid config`: `shopFromRow({ config: { slug: 'x' } })` throws.
  - **This task:** `live mode without env explains what is missing`: set `process.env.NEXT_PUBLIC_DATA_MODE = 'live'`, unset the URL, and `getShopRepository()` throws the exact message above. This replaces the existing "live throws Stage 2" test.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement both repositories, the client factory, the mode switch, the seed script, `.env.example`** (keys only, no values) **and the README "Live mode" steps:**
  1. create a Supabase project
  2. `npx supabase db push`
  3. fill `.env.local`
  4. `npm run seed`
  5. `NEXT_PUBLIC_DATA_MODE=live npm run dev`

- [ ] **Step 4: Run the full verification gate including `npm run build`.** Expected: PASS.

- [ ] **Step 5: Manual live check** (needs a Supabase project, or `npx supabase start` with Docker):
  1. Seed it.
  2. Open `/s/eroor-demo/menu` in live mode, and place a pickup order for tomorrow.
  3. Expected:
     - a row appears in `orders` with `total_paise` matching the review step
     - the success screen's link contains `?k=`
     - opening that link shows the order
     - changing one character of `k` shows "not found"
  4. Record the result in the PR description.

- [ ] **Step 6: Commit:** `git commit -m "feat: live Supabase repositories behind NEXT_PUBLIC_DATA_MODE=live"`

---

## What this plan leaves for the next plans (from the same spec)

| Plan | Spec items | Depends on |
|---|---|---|
| **Plan 2: Baker login & sign-up** | Phase 1 items 1 (phone-number login) and 2 (5-minute wizard). Guard `/s/[slug]/kitchen` with login and the `staff` table. Kitchen board on live data. Revoke staff UPDATE on orders `id, shop_id, code, access_token, created_at`. Column-targeted order updates (no stale whole-row overwrite). Atomic enquiry→order convert RPC. `crypto`-safe ids verified in the two-phone test. | Plan 1 |
| **Plan 3: Order link experience** | Phase 1 items 3 (light order page, Malayalam/English), 4 (subdomain middleware + `getShopByDomain` + `/s/<shop>` redirect), 5 (live board alerts) and 9 (share kit: bio link, quick replies, QR). Also SEO quick wins: per-page titles, `noindex` on kitchen and order pages, robots and sitemap. Public `get_slot_availability(slug, date)` RPC for checkout. Customer order-status polling of `get_order_for_customer` (spec §6 step 4). Snapshot product names into order lines. Realtime channels only for signed-in staff. Open the Google review window before awaiting the RPC. `custom_domain` lowercase/port handling. | Plans 1–2 |
| **Plan 4: Photos & hardening** | Phase 1 items 7 (Supabase Storage uploads) and 8 (security headers). `next` and `zod` upgrades (audit finding 6). Remove `react-hook-form` and `@hookform/resolvers`. `PageTransition` theme colours. A CI workflow. Gates any pilot: body-size cap in `runJsonRoute`, per-IP/per-shop rate limit, `qty ≤ 50`, `.max()` on strings, `photoUrls` allow-list (`data:image/` or own storage); `server-only` package; deposit ≤ quote / total checks and status/payment check constraints. | Plans 1–3 |

Phase 2 (WhatsApp/Instagram automation, payment gateway, reports), Phase 3 (AI helper) and Phase 4 (directory) each get their own spec and plan after the pilot.
