# Stage C — Photos and Safety Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Customers and bakers attach real photos that are stored properly (not stuffed inside orders). Fake-order floods, oversized requests and impossible money values are refused. The site sends safe browser headers, old library holes are closed, every change is checked automatically on GitHub, and Terms and Privacy pages exist.

**Spec:** `docs/superpowers/specs/2026-12-10-launch-roadmap.md` (Stage C).

**Builds on:** Stage A and Stage B plans.

## Global Constraints

Same as Stages A and B (money in paise, `shop_id` isolation and RLS, IST dates, service key only in `lib/server/*`, demo mode unchanged, placeholders only, files ≤ ~200 lines, gate `npm test && npm run typecheck && npm run lint && npm run build`).

- **Demo mode rule:** demo mode has no server and no storage. Photos stay as shrunk data URLs in browser storage there, exactly as before.
- **Live mode rule:** a photo link the server accepts must point into our own `photos` bucket, under the same shop's folder.
- **Privacy rule:** rate-limit keys never hold a raw IP address; they hold a short SHA-256 hash.

## Review Focus

1. **Sixty fast orders from one address.** The first 10 in 10 minutes pass, the rest get 429 `rate_limited`. Tested in Task 4 (handler) and the PGlite test for `hit_rate_limit`.
2. **A crafted order carries a photo link to another site or another shop's folder.** The server answers 400 `bad_photo`. Tested in Task 6.
3. **A 5 MB JSON body.** `runJsonRoute` answers 413 before parsing. Tested in Task 3.
4. **Staff try to save a deposit larger than the total, or a made-up status.** The database refuses. Tested in Task 5.
5. **Upgrading zod to v4 changes error wording or record parsing.** All existing tests stay green. Tested in Task 2.

---

### Task 1: GitHub Actions gate

**Files:** `.github/workflows/ci.yml`.

- On every push and pull request: Node 22, `npm ci`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, with `NEXT_TELEMETRY_DISABLED=1`. Cancel older runs on the same branch.

Commit: `ci: run tests, types, lint and build on every push and PR`

### Task 2: Library upkeep and browser safety headers

**Files:** `package.json` (zod 4, `server-only`, remove `react-hook-form` and `@hookform/resolvers`, `overrides.postcss` to the fixed 8.5 line), `lib/schemas.ts` (zod 4: two-argument `z.record`), `lib/server/supabase-admin.ts` (`import 'server-only'`), `vitest.config.ts` (alias `server-only` to an empty module for tests), `next.config.ts` (`headers()`), `components/site/PageTransition.tsx` (theme colours), `components/kitchen/ProductEditor.tsx` (lint warning). Test: `tests/stage-c-security.test.ts`.

- Headers on every page: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security`.
- Order pages (`/s/:slug/order/:code` and `/order/:code`) send `Referrer-Policy: no-referrer`, so the secret link never leaks to another site.
- `next` stays on the newest 15.5 release (16 is a large rewrite); the PostCSS hole inside it is closed with an `overrides` entry. `npm audit` shows no high findings.

Commit: `chore: zod 4, server-only, safety headers, drop unused form packages`

### Task 3: Size and length limits

**Files:** `lib/server/json-route.ts` (64 KB cap: `Content-Length` check, then text length), `lib/schemas.ts` (max lengths on every customer text field; `qty` 1–50; at most 30 lines and 50 box items; enquiry weight ≤ 50 kg, servings ≤ 1000, quantity ≤ 5000). Tests: `tests/order-validation.test.ts`, `tests/server-routes.test.ts`.

Commit: `feat: cap request size, quantities and text lengths`

### Task 4: Rate limits in Postgres

**Files:** `supabase/migrations/0007_rate_limits.sql` (`rate_limits` table, RLS on with no policies; `hit_rate_limit(p_key, p_limit, p_window_seconds) returns boolean`, execute for `service_role` only), `lib/server/rate-limit.ts` (`clientIp(request)`, `hashKey`, `LIMITS`), `lib/server/json-route.ts` (passes `{ ip }` to handlers), order/enquiry/signup/upload handlers. Tests: `tests/db-rate-limits.test.ts`, `tests/server-handlers.test.ts`.

- Limits: orders 10 per IP per 10 min and 300 per shop per hour; enquiries 5 per IP per 10 min; uploads 20 per IP per 10 min; sign-ups 5 per IP per hour.
- Over the limit: 429 `rate_limited`, "Too many tries. Please wait a few minutes and try again."
- A missing `hit_rate_limit` (old database) fails open with a log line, so orders are never lost to a setup slip.

Commit: `feat: per-address and per-shop rate limits`

### Task 5: Money and status checks in the database

**Files:** `supabase/migrations/0008_money_checks.sql`. Test: `tests/db-money-checks.test.ts`.

- `orders`: status and payment status only from the allowed lists; all paise ≥ 0; `paid_paise ≤ total_paise`; `deposit_paise ≤ total_paise`.
- `enquiries`: status from its list; quote and deposit ≥ 0; deposit ≤ quote.

Commit: `feat: database refuses impossible money and status values`

### Task 6: Photo storage and the upload link

**Files:** `supabase/migrations/0009_photo_storage.sql` (public `photos` bucket, 2 MB, JPEG/PNG/WebP; skipped where there is no `storage` schema), `tests/db/pglite-harness.ts` (tiny `storage.buckets` stub), `lib/photos.ts` (`PHOTO_LIMITS`, `photoFolder`, `isOwnPhotoUrl`), `lib/server/uploads.ts` (`handleCreateUpload`), `app/api/shops/[slug]/uploads/route.ts`, `lib/server/supabase-admin.ts` (`createSignedUpload`, `isStaffOfShop`, `photoBase`), order and enquiry handlers (own-storage check). Tests: `tests/photos.test.ts`, `tests/db-photo-storage.test.ts`.

- Body `{ kind: 'reference' | 'product', contentType, size }`. Only `image/jpeg|png|webp`, at most 2 MB. `product` needs a signed-in staff member of that shop.
- Answer `{ uploadUrl, publicUrl }`; the path is `shops/<shopId>/<kind>/<uuid>.<ext>`.
- Orders: every `photo` option value must be an own-storage link of this shop (or empty). Enquiries: same for each of the ≤ 3 `photoUrls`. Otherwise 400 `bad_photo`.

Commit: `feat: signed photo uploads to our own storage`

### Task 7: Photo uploads in the app

**Files:** `lib/photo-upload.ts` (`uploadPhoto(slug, file, kind)`: shrink with `resizeImageToDataUrl`; demo returns the data URL; live asks for a link, PUTs the blob, returns the public URL), `components/custom/PhotoUpload.tsx`, `components/menu/OptionGroupField.tsx`, `components/kitchen/ProductEditor.tsx` (photo field), `components/kitchen/OrderCard.tsx` (reference photo thumbnails), `lib/whatsapp.ts` (live links are real now). Test: `tests/photo-upload.test.tsx`.

Commit: `feat: real photo uploads for reference photos and menu items`

### Task 8: Terms and Privacy pages

**Files:** `app/(platform)/terms/page.tsx`, `app/(platform)/privacy/page.tsx`, `components/legal/LegalLinks.tsx`, checkout review step and sign-up screen links, `app/sitemap.ts`. Test: `tests/legal-pages.test.tsx`.

- Plain-language drafts that say what we store (orders, WhatsApp numbers, photos, hashed addresses for spam protection), who sees it (only that baker), and how to ask for deletion. Marked "draft, have a lawyer check before launch".

Commit: `feat: terms and privacy pages linked from checkout and sign-up`

### Task 9: Smoke test and notes

**Files:** `tests/stage-c-smoke.test.tsx`, `README.md` (Stage C setup: run migrations 0007–0009), `CHANGELOG.md`.

Commit: `docs: Stage C smoke test and setup notes`
