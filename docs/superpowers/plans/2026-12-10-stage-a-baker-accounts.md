# Stage A — Baker Accounts and Menu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A home baker can log in with a one-time code, set up a shop in five short screens, and run it from a login-protected kitchen. From the kitchen they can edit their menu (including "sold out today") and their shop settings (including a cancellation policy). Staff edits can no longer clobber each other.

**Architecture:**
- **Sessions:** Supabase Auth through `@supabase/ssr`, which keeps the session in cookies:
  - the browser client signs in
  - `middleware.ts` refreshes the session
  - server components read it with a cookie-bound client
- **Shop creation:** a single service-role SQL function creates the shop, owner, settings and products in one transaction.
- **Menu and settings edits:** a new `ShopAdminRepository`, using the signed-in browser client under the existing RLS.
- **Order changes:** go through small `security invoker` SQL functions, so each change touches only its own columns.
- **Demo mode** (`NEXT_PUBLIC_DATA_MODE=demo`, the default) keeps working without login. The Menu and Settings tabs are read-only there.

**Tech Stack:**
- Next.js 15 App Router, TypeScript strict, Vitest
- `@supabase/supabase-js` 2.x and `@supabase/ssr` (new)
- PGlite tests through `tests/db/pglite-harness.ts`

**Spec:**
- `docs/superpowers/specs/2026-12-10-launch-roadmap.md` (Stage A)
- `docs/superpowers/specs/2026-12-10-chat-first-home-bakers-design.md` (§3 Phase 1 items 1–2)

## Global Constraints

- **Money:** integer paise only, in `*Paise` fields. Format with `formatInr(paise)`. Bakers type whole rupees, and `rupeesToPaise` converts them (Task 3).
- **Isolation:**
  - every new table has `shop_id not null` with RLS on
  - staff policies use `public.is_shop_staff(shop_id)` with `WITH CHECK`
  - `security definer` functions set `search_path = ''`
- **Time:** dates and "today" use `Asia/Kolkata` through `toIstDateString` / `addDaysToDateString` in `lib/lead-time.ts`. Never use the server's local date.
- **Secrets:** `SUPABASE_SERVICE_ROLE_KEY` is read only in `lib/server/*`. Browser code uses only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Modes:** demo mode behaves exactly as today, with no login. Live mode requires a staff session for `/s/[slug]/kitchen`.
- **Placeholders:** no real shop names, phone numbers, UPI IDs or FSSAI numbers in code, tests or seeds (`AGENTS.md` rule 1).
- **Files:** keep them focused, ≤ ~200 lines where practical.
- **Verification gate for every task:** `npm test && npm run typecheck && npm run lint`, plus `npm run build` when `app/` or `components/` change.
- **Commits:** end with the `Co-Authored-By:` and `Claude-Session:` lines given to the executor.

## Review Focus

1. **Link name typed as `Amma's Cakes `, `amma`, or one already taken.** The baker gets a normalised suggestion (`ammas-cakes`) or a clear "taken" / "too short" message, never a server error. Tested in Task 3 (`normalizeSlug`) and Task 5 (`signup rejects a taken slug with 409`).
2. **A baker signed in for shop A opens `/s/shop-b/kitchen`.** They see a "no access" page and none of B's data. Tested in Task 1 (`resolveKitchenAccess forbids non-staff`).
3. **Login link with `?next=https://evil.example`.** After login the app ignores it and goes to the baker's own kitchen. Tested in Task 2 (`safeNextPath`).
4. **Two phones: one marks an order paid while the other moves it to "preparing".** Both changes survive. Tested in Task 8 (`status and payment updates do not overwrite each other`).
5. **Price typed as `650`, `650.50`, `₹ 1,200` or `-5`.** Whole rupees are accepted (`1,200` → `120000`). Decimals and negatives get a plain message. Tested in Task 3 (`rupeesToPaise`).

---

## File Structure

| File | Responsibility |
|---|---|
| `lib/supabase-client.ts` (modify) | Browser client becomes cookie-based (`createBrowserClient`) |
| `lib/auth/server.ts` (create) | `createServerAuthClient()` and `getSessionUser()` for server components and routes |
| `lib/auth/access.ts` (create) | Pure `resolveKitchenAccess`, `safeNextPath` |
| `lib/auth/otp.ts` (create) | `parseLoginTarget` (phone or email) |
| `middleware.ts` (modify) | Live-mode session refresh on auth-relevant paths |
| `app/(platform)/login/page.tsx`, `components/auth/LoginForm.tsx` (create) | Two-step one-time-code login |
| `app/(platform)/signup/page.tsx`, `components/signup/*` (create) | Five-screen wizard |
| `lib/shop-builder.ts`, `lib/slug.ts`, `lib/money-input.ts` (create) | Pure sign-up helpers |
| `lib/schemas.ts`, `lib/types.ts` (modify) | `policies`, `SignupInputSchema`, `SimpleProductInputSchema` |
| `supabase/migrations/0004_accounts_menu.sql` (create) | `create_shop_for_owner`, `sold_out` table |
| `supabase/migrations/0005_order_edit_safety.sql` (create) | Column grants, `set_order_status`, `set_order_payment`, `convert_enquiry_to_order` |
| `lib/server/signup.ts`, `app/api/signup/route.ts`, `app/api/signup/slug/route.ts` (create) | Server side of sign-up |
| `lib/repo/admin-types.ts`, `lib/repo/supabase-admin-repo.ts`, `lib/repo/demo-admin.ts` (create) | `ShopAdminRepository` |
| `components/kitchen/MenuView.tsx`, `ProductEditor.tsx`, `SettingsView.tsx` (create) | New kitchen tabs |
| `app/s/[slug]/kitchen/page.tsx`, `components/kitchen/KitchenShell.tsx`, `KitchenHeader.tsx` (modify) | Guard, tabs, logout |

---

### Task 1: Cookie sessions and the kitchen guard

**Files:**
- Modify:
  - `package.json` (dependency `@supabase/ssr`)
  - `lib/supabase-client.ts`
  - `middleware.ts`
  - `app/s/[slug]/kitchen/page.tsx`
- Create:
  - `lib/auth/server.ts`
  - `lib/auth/access.ts`
  - `components/kitchen/NoAccess.tsx`
- Test: `tests/auth-access.test.ts`

**Interfaces:**
- Produces:

```ts
// lib/auth/access.ts
export type KitchenAccess = 'allow' | 'login' | 'forbidden';
export function resolveKitchenAccess(a: { mode: 'demo' | 'live'; userId: string | null; isStaff: boolean }): KitchenAccess;
// lib/auth/server.ts  (server only; uses next/headers cookies())
export async function createServerAuthClient(): Promise<SupabaseClient>;
export async function getSessionUser(): Promise<{ id: string; phone?: string; email?: string } | null>;
export async function isStaffOf(slug: string): Promise<boolean>; // staff row joined to shops.slug, under RLS
```

- [ ] **Step 1: Write the failing tests** `resolveKitchenAccess`:
  - demo, no user → `'allow'`
  - live, no user → `'login'`
  - live, user, not staff → `'forbidden'`
  - live, user, staff → `'allow'`
- [ ] **Step 2: Run it.** `npx vitest run tests/auth-access.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement.**
  - **Browser client:** in `getSupabaseClient()`, the browser branch uses `createBrowserClient(url, anonKey)` from `@supabase/ssr`. The server branch stays session-less.
  - **`createServerAuthClient`:** uses `createServerClient` with `cookies()`.
  - **Middleware:** in live mode, refreshes the session only for `/login`, `/signup`, `/api/signup*` and `/s/*/kitchen`, using the documented `@supabase/ssr` middleware pattern. Demo mode is untouched, and the existing `?shop=` redirect stays.
  - **Kitchen page:**
    - `login` → `redirect('/login?next=/s/<slug>/kitchen')`
    - `forbidden` → render `<NoAccess shopName />` with the text "This kitchen belongs to another baker. Log out and sign in with the right number."
- [ ] **Step 4: Run the full gate including `npm run build`** (build must pass with no Supabase env vars in demo mode). Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "feat: cookie sessions and login-guarded kitchen in live mode"`

---

### Task 2: One-time-code login page

**Files:**
- Create:
  - `lib/auth/otp.ts`
  - `app/(platform)/login/page.tsx`
  - `components/auth/LoginForm.tsx`
- Modify: `components/kitchen/KitchenHeader.tsx` (Log out button, live mode only)
- Test: `tests/login.test.tsx`

**Interfaces:**
- Consumes: `normalizeIndianPhone` (`lib/phone.ts`), `getSupabaseClient`.
- Produces:

```ts
export type LoginTarget = { kind: 'phone'; phone: string /* '+91' + 10 digits */ } | { kind: 'email'; email: string };
export function parseLoginTarget(raw: string): LoginTarget | null;
export function safeNextPath(next: string | null | undefined): string | null; // in lib/auth/access.ts
export interface OtpAuth {
  sendCode(t: LoginTarget): Promise<void>;          // signInWithOtp({ phone } | { email, options: { shouldCreateUser: true } })
  verifyCode(t: LoginTarget, code: string): Promise<void>; // verifyOtp({ phone, token, type: 'sms' } | { email, token, type: 'email' })
  myShopSlugs(): Promise<string[]>;                 // staff rows of auth.uid() joined to shops.slug
}
```

- [ ] **Step 1: Write the failing tests:**
  - `parseLoginTarget`:
    - `'098470 12345'` → `{ kind: 'phone', phone: '+919847012345' }`
    - `'Baker@Example.com '` → `{ kind: 'email', email: 'baker@example.com' }`
    - `'12345'` → `null`
  - `safeNextPath`:
    - `'/s/a/kitchen'` → same
    - `'https://evil.example'` → `null`
    - `'//evil.example'` → `null`
    - `undefined` → `null`
  - `LoginForm` (fake `OtpAuth`):
    1. type a number, press "Send code": `sendCode` is called, and the code box appears
    2. enter `123456`, press "Log in": `verifyCode` is called
    3. with `myShopSlugs` → `['candy-demo']`, the router goes to `/s/candy-demo/kitchen`
    4. with `[]`, it goes to `/signup`
  - A failed verify shows "That code didn't work. Check it or ask for a new one."
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `LoginForm` takes `auth: OtpAuth` and `next: string | null` props. The page builds the real `OtpAuth` from `getSupabaseClient()`.
  - `next` (when safe) wins over the slug redirect.
  - In demo mode the page shows "Login is only needed in live mode" and links to `/s/candy-demo/kitchen`.
  - The 30-second "resend code" timer uses local state.
- [ ] **Step 4: Run the full gate including build.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "feat: phone or email one-time-code login"`

---

### Task 3: Sign-up data rules (pure)

**Files:**
- Create:
  - `lib/slug.ts`
  - `lib/money-input.ts`
  - `lib/shop-builder.ts`
- Modify:
  - `lib/schemas.ts` (`policies`, `SignupInputSchema`, `SimpleProductInputSchema`)
  - `lib/types.ts`
- Test: `tests/shop-builder.test.ts`

**Interfaces:**
- Produces:

```ts
// lib/slug.ts
export const RESERVED_SLUGS: readonly string[]; // includes 'www','app','api','admin','login','signup','kitchen','s','static','assets','help','support','mail','candy-demo','eroor-demo'
export function normalizeSlug(raw: string): string;            // lowercase, spaces/_/' → '-', strip others, collapse '-', trim '-'
export function slugProblem(slug: string): 'too_short' | 'too_long' | 'reserved' | 'invalid' | null; // 3–30 chars, /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/
// lib/money-input.ts
export function rupeesToPaise(raw: string): { paise: number } | { error: string };
// lib/schemas.ts
// ShopConfigSchema gains: policies: z.object({ cancellation: z.string().trim().min(1).max(600) }).optional()
export const POLICY_PRESETS: readonly string[]; // 3 presets, see Step 3
export const SimpleProductInputSchema; // { name 1–60, description ≤300 optional, pricePaise int 100..10_000_000, category, shape, bg (#RRGGBB), eggless bool, veg bool, orderStyle 'simple'|'enquiry' }
export const SignupInputSchema; // { shopName 2–60, slug, whatsapp, upiId (/^[\w.\-]{2,}@[a-zA-Z]{2,}$/), fssai (/^\d{14}$/), area 2–60, themePreset, customLeadDays 0–30, closedDays int[0..6], sameDayCutoff HH:mm, slots [{label, capacity 1–100}] 1–6, deliveryZones [{label, feePaise}] 0–10, products SimpleProductInput[] 1–10, policy string? }
// lib/shop-builder.ts
export function buildShopFromSignup(input: SignupInput): { config: ShopConfig; copy: ShopCopy; products: Product[] };
export function orderPrefixFor(shopName: string): string; // first letters of first two words, uppercased, padded with 'X' to 2; e.g. 'Amma Cakes' → 'AC', 'Bake' → 'BX'
export function productIdFor(name: string, taken: Set<string>): string; // normalizeSlug(name) + '-2', '-3' … on clash
```

- [ ] **Step 1: Write the failing tests:**
  - `normalizeSlug("Amma's Cakes ")` → `'ammas-cakes'`
  - `slugProblem('ab')` → `'too_short'`; `slugProblem('admin')` → `'reserved'`; `slugProblem('ok-shop')` → `null`
  - `rupeesToPaise`:
    - `'650'` → `{ paise: 65000 }`
    - `'₹ 1,200'` → `{ paise: 120000 }`
    - `'650.50'` → error `'Use whole rupees, like 650'`
    - `'-5'` → error `'Enter a price above ₹0'`
    - `''` → error `'Enter a price'`
  - `buildShopFromSignup(validInput)`:
    - the result passes `ShopConfigSchema.parse` and `ProductSchema.parse` for every product
    - `config.slug === input.slug` and `config.orderPrefix === 'AC'` for `'Amma Cakes'`
    - `config.whatsapp === '919847012345'` for input `'098470 12345'`
    - products keep their input order (`sort` 0,1,2), `active: true`, and no `image`
    - `config.policies.cancellation === input.policy` when given
  - `SignupInputSchema` rejects:
    - 11 products
    - `fssai: '123'`
    - `upiId: 'nobody'`
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** with these defaults. Every other `ShopConfig` field gets a neutral value that the schema accepts:
  - `displayFont: 'Fraunces'`
  - `tagline: 'Home-baked to order in ' + area`
  - `address: area + ', Kochi'`
  - `mapsUrl: 'https://maps.google.com/?q=' + encodeURIComponent(area + ' Kochi')`
  - `hours: 'Orders by pre-booking'`
  - `bookingWindowDays: 30`
  - `minDeliveryOrderPaise: 0`
  - `categories: [{ id: 'cakes', label: 'Cakes' }, { id: 'bakes', label: 'Bakes & treats' }]`
  - `occasions: [{ id: 'birthday', label: 'Birthday' }, { id: 'anniversary', label: 'Anniversary' }, { id: 'any', label: 'Any day' }]`
  - slot ids `slot-1…`, zone ids `zone-1…`
  - `boxes: []`, `deals: []`
  - `copy` from short templates using the shop name; `pausedBanner: 'We are not taking new orders right now. Message us on WhatsApp.'`

  The `POLICY_PRESETS` copy, verbatim:
  1. `'Advance is non-refundable once your order is confirmed.'`
  2. `'Cancel at least 2 days before for a full refund of the advance. After that the advance is non-refundable.'`
  3. `'Custom cakes: advance is non-refundable. Other items: cancel by the day before for a full refund.'`
- [ ] **Step 4: Run the full gate.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "feat: sign-up rules, slug and price helpers, cancellation policy field"`

---

### Task 4: Database for accounts and sold-out days

**Files:**
- Create: `supabase/migrations/0004_accounts_menu.sql`
- Test: `tests/db-accounts.test.ts`

**Interfaces:**
- Produces:
  - **`create_shop_for_owner(p_user_id uuid, p_slug text, p_config jsonb, p_copy jsonb, p_products jsonb) returns uuid`**
    - `security definer`, `search_path = ''`, executable by `service_role` only (revoke from public, anon, authenticated)
    - in one transaction it:
      1. raises `already_has_shop` (P0001) if the user is in `staff`
      2. raises `slug_taken` (P0001) on a duplicate slug
      3. inserts the shop (`active true`, `plan 'free'`), staff (`role 'owner'`), `shop_settings` (defaults), and products from `p_products` (each element `{ product_id, details, sort }`)
    - returns the shop id
  - **Table `sold_out`:**
    - columns: `shop_id uuid not null references shops on delete cascade`, `day date not null`, `product_ids text[] not null default '{}'`, `primary key (shop_id, day)`
    - RLS: `select` for `anon, authenticated` when `public.is_shop_active(shop_id)`; insert, update and delete for staff with `WITH CHECK`
    - add it to the `supabase_realtime` publication with the same guarded `do $$` block as 0003

- [ ] **Step 1: Write the failing tests** (use `createTestDb`, `withRole`):
  - `create_shop_for_owner creates shop, owner, settings and products`
  - `rejects a second shop for the same user` → `already_has_shop`
  - `rejects a taken slug` → `slug_taken`
  - `only service_role can call create_shop_for_owner`
  - `sold_out is public-readable for active shops only`
  - `staff of A cannot write B's sold_out`
- [ ] **Step 2: Run them.** `npx vitest run tests/db-accounts.test.ts`. Expected: FAIL.
- [ ] **Step 3: Write the migration.**
- [ ] **Step 4: Run the full gate.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "feat: shop creation function and sold-out days table"`

---

### Task 5: Sign-up API and the five-screen wizard

**Files:**
- Create:
  - `lib/server/signup.ts`
  - `app/api/signup/route.ts`
  - `app/api/signup/slug/route.ts`
  - `app/(platform)/signup/page.tsx`
  - `components/signup/SignupWizard.tsx`
  - `components/signup/steps/*.tsx` (one per screen)
  - `components/signup/SimpleProductFields.tsx` (also used by Task 7)
- Modify:
  - `lib/server/supabase-admin.ts` (add `createShop` and `isSlugTaken` to the admin deps)
  - `app/(platform)/page.tsx` (add "Start free" → `/signup` and "Baker login" → `/login`)
- Test: `tests/signup.test.tsx`

**Interfaces:**
- Consumes: `SignupInputSchema`, `buildShopFromSignup`, `slugProblem`, `normalizeSlug` (Task 3); `create_shop_for_owner` (Task 4); `getSessionUser` (Task 1); `runJsonRoute` (`lib/server/json-route.ts`).
- Produces:

```ts
export interface SignupDeps {
  isSlugTaken(slug: string): Promise<boolean>;
  createShop(userId: string, built: ReturnType<typeof buildShopFromSignup>): Promise<{ shopId: string }>; // maps P0001 slug_taken / already_has_shop to SignupConflict
}
export function handleSignup(deps: SignupDeps, userId: string | null, body: unknown): Promise<HandlerResult>;
export function handleSlugCheck(deps: SignupDeps, raw: string | null): Promise<HandlerResult>; // 200 { slug, available, problem }
```

- **Responses:**
  - `201 { slug }`
  - `401 { code: 'login_required' }`
  - `400 { code: 'bad_request', message }` (first zod issue, in plain words)
  - `409 { code: 'slug_taken' | 'already_has_shop', message }`
  - `503 not_configured`, the same as the order routes

- [ ] **Step 1: Write the failing tests:**
  - `signup creates the shop for the signed-in user`: 201, and `createShop` is called with `config.slug === 'ammas-cakes'`
  - `signup needs login`: 401
  - `signup rejects a taken slug with 409`
  - `signup rejects a second shop with 409 already_has_shop`
  - `slug check normalises and reports reserved names`: `'Admin'` → `{ slug: 'admin', available: false, problem: 'reserved' }`
  - The wizard, with fake `fetch`:
    - "Next" is disabled until screen 1 is valid
    - entering `650` as a product price shows `₹650` on the review screen
    - "Finish" posts once and routes to `/s/<slug>/kitchen?welcome=1`
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The wizard holds all answers in one `useState` and posts once at the end.
  - Screen order:
    1. shop name and link (live availability check, debounced 400 ms)
    2. WhatsApp number and UPI ID
    3. FSSAI number, with help text: "Don't have one yet? Apply on foscos.fssai.gov.in — it's needed to sell food online."
    4. rules: notice days, closed days, cut-off, slots, delivery areas, cancellation policy (`POLICY_PRESETS` or your own)
    5. products (1–10), using `SimpleProductFields`
  - A review screen comes before "Finish".
  - In demo mode the page says sign-up needs live mode.
- [ ] **Step 4: Run the full gate including build.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "feat: five-screen baker sign-up"`

---

### Task 6: Admin repository and sold-out plumbing

**Files:**
- Create:
  - `lib/repo/admin-types.ts`
  - `lib/repo/supabase-admin-repo.ts`
  - `lib/repo/demo-admin.ts`
- Modify:
  - `lib/repo/index.ts` (`getShopAdminRepository()`, `isLiveMode()`)
  - `lib/repo/types.ts` (`ShopRepository.listSoldOut`)
  - `lib/repo/demo-shop.ts`, `lib/repo/supabase-shop.ts`
  - `lib/order-validation.ts` (context field `soldOutProductIdsByDay`)
  - `lib/server/create-order.ts` (`OrderDeps.listSoldOut`)
  - `lib/server/supabase-admin.ts`
  - `app/s/[slug]/(site)/menu/page.tsx`, `components/checkout/CheckoutModal.tsx`, `components/menu/LeadTimeNote.tsx` (pass sold-out days into `calculateEarliestDates`)
- Test: `tests/admin-repo.test.ts`, `tests/order-validation.test.ts`, `tests/server-handlers.test.ts`

**Interfaces:**
- Produces:

```ts
export interface ShopAdminRepository {
  readonly editable: boolean;                                    // demo: false, live: true
  listAllProducts(slug: string): Promise<Product[]>;             // includes inactive, ordered by sort
  saveProduct(slug: string, product: Product): Promise<Product>; // ProductSchema.parse, upsert on (shop_id, product_id)
  setProductActive(slug: string, productId: string, active: boolean): Promise<void>;
  setSoldOut(slug: string, day: string, productIds: string[]): Promise<void>; // empty array deletes the row
  updateShopConfig(slug: string, config: ShopConfig): Promise<ShopConfig>;    // ShopConfigSchema.parse; id/slug forced from the row
  updateShopCopy(slug: string, copy: ShopCopy): Promise<ShopCopy>;
  setChime(slug: string, chime: boolean): Promise<void>;
}
// ShopRepository gains:
listSoldOut(slug: string, fromDay: string, toDay: string): Promise<Record<string, string[]>>; // demo: {}
// OrderDeps gains:
listSoldOut(shopId: string, day: string): Promise<string[]>;
```

- **Demo admin repo:**
  - every write throws `Error('Editing needs live mode.')`
  - `listAllProducts` returns the tenant products
- [ ] **Step 1: Write the failing tests:**
  - `live saveProduct upserts and rejects invalid products` (fake client)
  - `updateShopConfig keeps id and slug from the row`
  - `demo admin repo is read-only`: `editable === false`, and writes throw the exact message
  - `rejects a product sold out that day`: in `tests/order-validation.test.ts`, with `soldOutProductIdsByDay: { '2026-12-16': ['wheat-cinnamon-rolls-4'] }` and the base input → code `date_unavailable`
  - `handler passes sold-out days to validation`: in `tests/server-handlers.test.ts`, the fake `listSoldOut` returns the roll id → 422 `date_unavailable`
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The live admin repo uses `getSupabaseClient()`, which is the signed-in browser client.
  - The menu page loads `listSoldOut(slug, today, today + bookingWindowDays)` on the server and passes it down to `MenuClient` → `CheckoutModal` / `LeadTimeNote`.
- [ ] **Step 4: Run the full gate including build.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "feat: shop admin repository and sold-out days in ordering"`

---

### Task 7: Menu and Settings tabs in the kitchen

**Files:**
- Create:
  - `components/kitchen/MenuView.tsx`
  - `components/kitchen/ProductEditor.tsx`
  - `components/kitchen/SettingsView.tsx`
- Modify:
  - `components/kitchen/KitchenShell.tsx` (tabs `'menu'` and `'settings'`, desktop and mobile nav)
  - `app/s/[slug]/kitchen/page.tsx` (pass `copy`; on `?welcome=1` show the shop link with a copy button)
- Test: `tests/kitchen-admin.test.tsx`

**Interfaces:**
- Consumes:
  - `ShopAdminRepository` (Task 6)
  - `SimpleProductFields` (Task 5)
  - `rupeesToPaise`, `productIdFor`, `POLICY_PRESETS` (Task 3)
  - `toIstDateString` (`lib/lead-time.ts`)

- **MenuView:**
  - a list of all products, showing name, `formatInr(pricePaise)`, a Hidden badge and a "Sold out today" switch
  - "Add item" opens `ProductEditor`
  - `simple` and `enquiry` products are fully editable
  - for `options` and `box` products, only name, price, description, active and sold-out can be edited; option groups show read-only with "Ask us to change options"
- **SettingsView:**
  - notice days, closed days, same-day cut-off, slots (label and capacity), delivery areas (label and ₹ fee), minimum delivery amount
  - pause message (`copy.pausedBanner`), cancellation policy (preset or custom), chime switch
  - "Save" validates and shows any error inline
- **Demo mode:** both tabs render read-only, with the note "Editing needs live mode."

- [ ] **Step 1: Write the failing tests** (fake admin repo):
  - `adding an item saves a valid product`: name `Plum Cake`, price `650` → `saveProduct` gets `{ id: 'plum-cake', pricePaise: 65000, orderStyle: 'simple', active: true }`
  - `sold out today toggles today's IST date`: with system time `2026-12-15T20:00:00Z` (IST 16th) → `setSoldOut(slug, '2026-12-16', [id])`
  - `hiding an item calls setProductActive(false)`
  - `settings saves a picked policy preset`: `updateShopConfig` gets `policies.cancellation === POLICY_PRESETS[1]`
  - `invalid settings show the error and do not save`: slot capacity `0`
  - `demo mode shows read-only tabs`
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the full gate including build.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "feat: menu and settings tabs in the kitchen"`

---

### Task 8: Order edits that can't clobber each other

**Files:**
- Create: `supabase/migrations/0005_order_edit_safety.sql`
- Modify:
  - `lib/repo/supabase-orders.ts` (status and payment use the RPCs)
  - `lib/repo/supabase-enquiries.ts` (convert uses the RPC, keeping the existing fresh-code retry)
- Test: `tests/db-order-safety.test.ts`, `tests/supabase-repo.test.ts`

**Interfaces:**
- Produces (all `security invoker`, so RLS applies; executable by `authenticated`):
  - **Column grants:**
    - `revoke update on public.orders from authenticated`
    - `grant update (status, payment_status, paid_paise, deposit_paise, fulfil_date, slot_id, subtotal_paise, delivery_paise, total_paise, details) on public.orders to authenticated`
    - the same pattern for `enquiries`, excluding `id, shop_id, created_at`
  - **`set_order_status(p_order_id uuid, p_status text, p_at timestamptz) returns jsonb`**
    - updates only `status`, and `details` via `details || jsonb_build_object('statusChangedAt', p_at)`, plus `confirmedAt` = `p_at` when `p_status = 'confirmed'` and it isn't already set (this mirrors `lib/repo/demo.ts:118-125`)
    - returns `to_jsonb(row)`
  - **`set_order_payment(p_order_id uuid, p_payment_status text, p_paid_paise int) returns jsonb`**
    - updates only `payment_status` and `paid_paise`
    - raises `paid_exceeds_total` when paid > total
  - **`convert_enquiry_to_order(p_enquiry_id uuid, p_order jsonb) returns uuid`**
    - locks the enquiry (`for update`)
    - raises `already_converted` if `order_id` is set or the status is `'won'`
    - inserts the order (`p_order` keys as in `orderToRow`, `shop_id` taken from the enquiry), then sets the enquiry to `status 'won'` with `order_id`, all in one statement block

- [ ] **Step 1: Write the failing tests:**
  - `staff cannot update code, access_token or created_at`
  - `status and payment updates do not overwrite each other`: `set_order_payment(paid)` then `set_order_status('preparing')`, with no re-read → both values are present
  - `set_order_status sets confirmedAt once`
  - `set_order_payment rejects paid above total`
  - `convert_enquiry_to_order converts once`: the second call raises `already_converted`, and there is exactly one order
  - `staff of A cannot convert B's enquiry`
  - In the live repo: `updateOrderStatus calls set_order_status`
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the migration and switch the live repo methods.**
- [ ] **Step 4: Run the full gate.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "fix: column-safe order edits and one-step enquiry conversion"`

---

### Task 9: Live-mode setup notes and end-to-end check

**Files:**
- Modify:
  - `README.md` (live-mode auth setup)
  - `.env.example` (no new keys unless needed)
- Test: `tests/stage-a-smoke.test.tsx`

- [ ] **Step 1: Write the failing smoke test.** Render the platform landing page and assert links to `/signup` and `/login`. Render the kitchen page in demo mode and assert there is no redirect.
- [ ] **Step 2: Run it.** Expected: FAIL until the Task 5 links exist. If they already exist, the test passes immediately; record that.
- [ ] **Step 3: README "Live mode: baker login" section:**
  1. In Supabase → Authentication, enable the **Phone** provider with an SMS provider. India needs DLT-registered templates, so start that early.
  2. Enable **Email** with the OTP template containing `{{ .Token }}`. This is the fallback until SMS is ready.
  3. Set the Site URL to the deployed domain.
  4. Run `npx supabase db push` (migrations 0004–0005).
  5. Do the manual check: sign up on phone A, log in on phone B with the same number and see the kitchen; log in with another number and see "no access".
- [ ] **Step 4: Run the full gate including build.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "docs: live-mode baker login setup and Stage A smoke test"`
