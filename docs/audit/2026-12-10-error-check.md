# Full-app error check — 2026-12-10

Checked `main` at 25b393f (Stages A–D and the ten shop designs).

## What was run

| Check | Result |
| --- | --- |
| `npm test`, `npm run typecheck`, `npm run lint -- --max-warnings=0`, `npm run build`, `npm audit` | All clean (385 tests before, 390 after) |
| All 10 migrations on a real local Supabase stack (`supabase start`, Postgres 17) and `supabase db lint` | Apply cleanly, no lint findings |
| Demo mode in a browser: platform pages, both demo shops, all 10 designs, phone (390px) and desktop (1366px), English and Malayalam | 128 page visits: no console errors, no crashes, no failed requests, no sideways scrolling |
| Accessibility (axe-core, WCAG 2 A/AA) on the same pages | See fixes below |
| Live mode against the local Supabase stack | Email code login, sign-up, second sign-up refused, kitchen, customer order through the API, Realtime update on the board, confirm and mark paid, customer order page, feedback with and without the right link, Settings save, pause and resume, expenses, photo upload links |
| Live-mode lock-outs | Another baker sees "No access" and cannot add menu photos to someone else's shop; anonymous visitors read no orders, enquiries, feedback or staff rows and cannot read expenses, item costs or rate limits; anonymous order inserts and `place_order` calls are refused; storage refuses files over 2 MB and non-images; foreign photo links are refused; bodies over 64 KB get 413; rate limits answer 429 |

## Fixed

1. **Practice buttons in real shops.** "Simulate order", "Simulate enquiry" and "+ Quick demo order" stayed in the kitchen in live mode. Each tap sent a real order with sample details to the shop's database, which would show up in its money report, insights, bestseller tag and slot counts. They now appear in the demo only.
2. **Unreadable item section in the Ganache design.** The "House signatures" panels use each item's own pastel colour as the background; with Ganache's light text that was close to invisible (contrast about 1:1). Dark designs now blend the item colour into the page (`--product-tint`, `productPanelBackground` in `lib/themes.ts`).
3. **Faint small text.** Grey helper text (`text-ink/55`–`/65`) and coloured badge text on its own tint fell just under the 4.5:1 reading level in most designs. Raised to `/75`–`/85`, and badges use new `text-success-ink` / `text-accent-ink` colours.
4. **Menu category filters** said they were tabs without being tabs (screen readers announced a broken tab list). They are now a labelled group of on/off buttons.

The only remaining checker note is the large shop name drawn faintly in the footer: it is decoration and is hidden from screen readers.

## Small things left as they are

- A customer with the private order link could leave feedback before the order is handed over (the page only shows the form after hand-over). Harmless.
- Per-item daily limits are checked without a lock, so two orders in the same instant could pass a cap by one. Slot limits are locked properly.
- Malayalam covers the main buttons only (known first draft).

## Stage E (owner's live setup) must cover

1. `npx supabase db push` all ten migrations (they applied cleanly here).
2. Supabase Auth: put `{{ .Token }}` in the "Magic Link" email template; set up custom SMTP, because Supabase's built-in email sends only a few emails an hour and only to the project's own team; Phone sign-in with a DLT-registered SMS provider; Site URL set to the real domain.
3. Host settings: `NEXT_PUBLIC_DATA_MODE=live`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only, never public), `NEXT_PUBLIC_SITE_URL`, and optionally `NEXT_PUBLIC_ROOT_DOMAIN` with a wildcard DNS record. `NEXT_PUBLIC_*` values are baked in when the app is built, so rebuild after changing them.
4. Do not run `npm run seed` on the real database unless the two demo shops should be public there (or switch them off afterwards).
5. Use a host that sets the visitor's address in `x-forwarded-for` itself (Vercel does); otherwise spam limits can be dodged.
6. Replace `{SUPPORT_CONTACT}` in the Terms and Privacy pages and have them checked.
7. After launch, repeat the live checks above once on the real project: place an order, open its link, change one letter of the `k=` code and see "not found".
8. Outage protection (added 2026-12-11): follow the owner checklist in `docs/reliability.md`: Supabase Pro plan with daily backups, an uptime monitor and status page on `/api/health`, and optionally the automatic order copy to each baker's WhatsApp.
