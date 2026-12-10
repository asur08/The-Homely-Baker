# Full audit of the `{PLATFORM}` bakery app

**Date:** 7 Dec 2026 · **Code checked:** branch `claude/zen-wozniak-3dx3a6`, commit `5efb66a`
**How it was checked:** Graphify project map, `ponytail-audit`, a security review, `engineering:architecture`, `design:accessibility-review`, `marketing:seo-audit` and `engineering:tech-debt`. I also ran the project's own checks and an automatic accessibility scanner on the built site.

---

## 1. The big picture

**What this app does:** It is one website "engine" that can power many bakery websites. Each bakery gets its own look, menu, prices and rules. Customers can build a box of treats, order cakes with options or ask for a custom cake. They pick a day and time, then send the order to the bakery on WhatsApp. The bakery has a "kitchen board" page for orders, quotes, payments and offers.

**Load I assumed:** About 5 to 50 bakeries, each with a few dozen orders a day, and customers mostly on phones in Kochi.

**The honest summary:**

- **As a sales demo, it is in good shape.**
  - All 64 tests pass, and the type check, lint and production build are clean.
  - The money maths is careful. Prices are always worked out again from the menu, so a customer can't change a price in their browser.
  - Dates use Indian time throughout.
- **It cannot take real orders yet.**
  - Every order is saved only inside the customer's own phone browser. The bakery never sees it on the kitchen board.
  - The only thing that really reaches the bakery is the WhatsApp message.
  - Your plan already says this gets fixed in "Stage 2" (Supabase). This audit agrees, and lists what must ship with it.
- **One urgent non-code issue.** The `beurre-de-vanille` demo shop uses what look like a real bakery's name, address, WhatsApp number, Instagram, Google rating and photos. That breaks your own project rule, and it could look like you're pretending to be them (see finding 2).

### Scorecard

| Area | Grade | One-line reason |
|---|---|---|
| Correctness of money, dates and order rules | 🟢 Good | Careful paise maths, India time, prices checked again on every order |
| Ready for real bakeries | 🔴 Not yet | Orders stay in the customer's browser. No login for the kitchen board |
| Security (today, demo) | 🟡 OK for a demo | Nothing reaches a server yet, so there's little to attack |
| Security (once live) | 🔴 Plan needed | Kitchen board login, unguessable order links, library updates |
| Subdomain plan | 🟡 Not started | Only `/s/<shop>` paths work. Subdomains are planned but not built |
| Accessibility | 🟡 Fair | Good motion settings. Pale text, dialogs and some labels need fixing |
| Search engines (SEO) | 🔴 Weak | No sitemap, robots file, Google business info or link previews |
| Code tidiness | 🟡 Fair | A few big files, 2 unused libraries, some half-built features |

### Fix these first

1. Remove or confirm the real bakery's details in the demo (finding 2).
2. Make "reference photo attached" true, or stop saying it (finding 5).
3. Before onboarding a paying bakery, build Stage 2 with **all** of these together: a shared database, a kitchen login, unguessable order links, and checks done on the server (findings 1, 3, 4, and section 5).
4. Add subdomain routing with one "main address" per page (section 5 and SEO section).
5. Add a sitemap, robots file and Google "bakery" info for each shop (SEO section).

---

## 2. Project map (Graphify)

Graphify read all 115 code files and the 6 planning documents. It drew a "map" of how everything connects: **745 parts, 2,314 links, 36 groups**.

- **Open the interactive map:** `docs/audit/project-map/graph.html` (open it in a browser, then click and search).
- **Written summary of the map:** `docs/audit/project-map/GRAPH_REPORT.md`

**What the map shows:**

- **The most connected parts.** These are like the train stations everything passes through: `ShopConfig` (89 links), `Product` (64), `formatInr()` (49), `Order` (39), `getOrderRepository()` (36). A change to these touches almost everything, so change them carefully and keep their tests strong.
- **No circular imports.** No two files depend on each other in a loop, which is healthy.
- **Main groups:** storefront sections, menu and tray, checkout, pricing and order storage, kitchen board, order status and UPI, custom-cake enquiry, WhatsApp messages, and the planning docs.
- **A useful clue.** The map shows `react-hook-form` sitting alone with nothing connected to it. That is how I found the 2 unused libraries (finding 11).
- **Map health warning:** 21 links point at things outside the project, such as library internals. 42 repeated links were merged into one. Neither changes the conclusions.
- **Skipped on purpose:** the 21 product photos. Reading them would have needed 21 separate helpers and added nothing to a code map.

---

## 3. Overall code audit (`ponytail-audit`)

Findings are numbered so you can say "fix 2 and 5".

### Must fix

**1. Orders never reach the bakery's kitchen board** (`lib/repo/demo.ts`, `lib/repo/index.ts`)
- **What this is:** The part of the app that saves orders, enquiries, payments and the "pause orders" switch.
- **Problem:** Everything is saved in the browser of whoever is using the page. A customer orders on their phone, so the order is saved on *their* phone. The bakery owner opens the kitchen board on *their* phone and sees nothing. The same is true for:
  - the "pause orders" switch
  - the per-slot capacity limit
  - marking an order as paid
- **Fix:** This is the planned Stage 2: a shared database (Supabase). Until then, treat the WhatsApp message as the only real order, and say so on screen.
- **If we skip it:** A real bakery would miss orders and could be overbooked.

**2. A real bakery's identity is used in the demo** (`tenants/beurre-de-vanille/config.ts`, `public/tenants/beurre-de-vanille/images/`, `app/(platform)/page.tsx`)
- **What this is:** The second demo shop.
- **Problem:** It uses what look like real details: name, street address, Instagram handle, a WhatsApp number (`9199950…`), a "4.7 ★ from 480 reviews" rating and product photos. Your own `AGENTS.md` rule #1 forbids this. Anyone testing the demo sends a real WhatsApp message to that number.
- **Fix:** If the bakery has **not** agreed in writing, change the shop to placeholder details, remove the photos, and point the landing page at `eroor-demo`. If they **have** agreed, write that down in the tenant folder and check the rating and number with them.
- **If we skip it:** Strangers' test orders reach a real business. It could also look like impersonation, or misuse of their photos.

**3. The kitchen board has no login** (`app/s/[slug]/kitchen/page.tsx`)
- **What this is:** The owner's control page.
- **Problem:** Anyone who types `/s/<shop>/kitchen` gets in. Today this is harmless, because it only shows data from their own browser. Once Stage 2 connects a real database, strangers would see every customer's name, phone and address, and could mark orders "paid".
- **Fix:** Ship the planned email-code login and per-shop access rules (Supabase RLS) **in the same release** as the database, never after it.
- **If we skip it:** Customer data leaks, and orders get changed by strangers.

**4. Order status links can be guessed** (`lib/order-code.ts`, `app/s/[slug]/(site)/order/[code]/page.tsx`)
- **What this is:** Each order gets a code like `ED-4F88`, and the page `/order/ED-4F88` shows its details.
- **Problem:** There are only about 923,000 possible codes per shop, which a simple script can try in a few hours. Once orders are in a database, that page would show strangers' names, phone numbers and home addresses.
- **Fix:** Keep the short code for people to read. Also add a long random secret to the link (for example `/order/ED-4F88?k=8f3c…`), or ask for the last 4 digits of the phone number before showing details.
- **If we skip it:** Customers' home addresses could leak.

**5. "Reference photo attached" is not true** (`lib/whatsapp.ts:26-27`, `lib/repo/demo-storage.ts:27`)
- **What this is:** Customers can add a design photo to a cake, or up to 3 photos to a custom-cake enquiry.
- **Problem:**
  - The WhatsApp message to the bakery says "Reference photo attached", but no photo is sent. The photo stays in the customer's browser.
  - For custom enquiries, the photos aren't mentioned at all.
  - Big photos can also fill the browser's storage (about 5 MB). The customer then sees a confusing technical error like `QuotaExceededError`.
- **Fix:**
  - Now: change the text to "I'll share my reference photo in this chat".
  - Catch the storage-full error in `writeStorage` and show a friendly message.
  - Stage 2: upload photos to Supabase Storage and put the link in the message.
- **If we skip it:** The bakery makes the wrong cake design, or the customer thinks the photo was sent when it wasn't.

**6. Known security holes in two libraries** (`package.json`)
- **What this is:** `npm audit` reports 2 high-risk problems:
  - `postcss`, which comes in through `next`
  - `zod`, the tool that checks customer input. Very large input can make it use up all its memory.
- **Problem:** The `zod` one matters once Stage 2 checks customer input on the server.
- **Fix:** Upgrade `next` and `zod` to fixed versions before going live. Both upgrades may need small code changes, so run the tests after.
- **If we skip it:** Someone could crash the server with one oversized request.

### Should fix

**7. The box-opening animation is always brown** (`components/site/PageTransition.tsx:131-147`)
- **What this is:** The "box opens" page transition.
- **Problem:** It has the Beurre de Vanille brown colours (`#3B2118`, `#3D231A`) typed straight in. Any other shop that turns on the box transition gets a brown box that clashes with its own colours. This breaks the "no shop colours inside components" rule.
- **Fix:** Use the theme colours instead: `var(--c-ink)` and `var(--c-accent)`.
- **If we skip it:** Shop #3 gets the wrong colours.

**8. Normal phone numbers are rejected** (`lib/tray-format.ts:71`)
- **What this is:** The step that cleans up a customer's WhatsApp number.
- **Problem:** Two common ways of typing a number fail with "Enter a valid 10-digit number":
  - with a leading 0, like `098470 12345`
  - with 91 in front, like `919847012345`
  There is also a second, different phone cleaner in `lib/whatsapp.ts:5`.
- **Fix:** Use one shared cleaner. Keep only the digits, then drop a leading `0` or `91` when the number is 11 or 12 digits long.
- **If we skip it:** Some customers give up at checkout.

**9. Half-built features look finished** (`tenants/eroor-demo/products.ts:111,134`, `lib/lead-time.ts:21`)
- **What this is:**
  - `dailyLimit`, a "max per day" setting. Two products are set to 18 and 12.
  - The "sold out on this day" setting.
- **Problem:** Neither is enforced anywhere. A customer can order 50 of an item limited to 12.
- **Fix:** Enforce them in Stage 2, which the spec already plans. Until then, remove `dailyLimit` from the demo data so the demo doesn't promise something it can't do.
- **If we skip it:** You demo a promise the app can't keep.

**10. The project's own rules and the code disagree** (`AGENTS.md` rule 5, `README.md`)
- **What this is:** The rule book says no GSAP or Lenis in Stage 1, and only plain shape pictures for products.
- **Problem:** GSAP and Lenis are used in 11 files, and real product photos are shipped. The README also still describes plain shapes.
- **Fix:** Decide which is right and update the other. Most likely, update the rules to match what you chose to build.
- **If we skip it:** Future helpers, human or AI, will "fix" the wrong side.

**11. Two libraries are installed but never used** (`package.json`)
- **What this is:** `react-hook-form` and `@hookform/resolvers`.
- **Problem:** Nothing imports them. I searched the whole project, including the tests.
- **Fix:** Remove both.
- **If we skip it:** Slower installs and more security warnings to track.

**12. A few files are too big** (`components/menu/MenuClient.tsx` 403 lines, `components/kitchen/KitchenShell.tsx` 394, `components/kitchen/OffersManagerView.tsx` 389, `components/menu/BoxBuilder.tsx` 302)
- **What this is:** Your rule is about 200 lines per file.
- **Problem:** Each of these does several jobs at once, so a change in one area risks breaking another.
- **Fix:** Split them by job. For example, take the data loading out of `KitchenShell` into its own hook.
- **If we skip it:** Changes get slower and riskier.

**13. Tests only run when someone remembers** (no `.github/workflows/`)
- **What this is:** Automatic checks on GitHub.
- **Problem:** There are none, so a broken change can be merged without anyone noticing.
- **Fix:** Add one small GitHub Actions file that runs `npm test && npm run typecheck && npm run lint && npm run build` on every push.
- **If we skip it:** Bugs reach bakeries.

### Nice to have

**14. Shop pages are rebuilt on every visit** (build output shows `ƒ /s/[slug]`)
- **What this is:** How Next.js prepares each shop page.
- **Problem:** Shop data only changes when you deploy, yet each visit rebuilds the page from scratch.
- **Fix:** Add `generateStaticParams` so the pages are built once, ahead of time.
- **If we skip it:** Pages load a little slower and cost a little more to host.

**15. `next lint` is being retired** (`package.json`)
- **What this is:** The command that runs the lint check.
- **Problem:** It will be removed in Next.js 16.
- **Fix:** Move to the plain ESLint command (`npx @next/codemod next-lint-to-eslint-cli .`).
- **If we skip it:** Lint breaks on the next upgrade.

**16. Small copy-pastes** (`firstParam()` in `app/s/[slug]/(site)/menu/page.tsx:15` and `custom/page.tsx:10`, the same input style string in 5 files)
- **What this is:** The same small piece of code written in more than one place.
- **Problem:** Each copy has to be changed by hand.
- **Fix:** Keep one shared copy of each.
- **If we skip it:** Small differences creep in over time.

- **Verdict:** Good demo, not yet a live product. Fix 2 and 5 now, and ship 1, 3, 4 and 6 together as Stage 2.
- **Lean:** About -60 lines and -2 dependencies possible.

---

## 4. Security review

> Note: the `security-review` skill only reviews a single change or pull request, so it refused to run on the whole project. I did the same checks by hand instead.

**Good things already in place**
- **Prices can't be faked:** Every order's prices are worked out again from the menu, ignoring any price the browser sends (`lib/pricing.ts:137`).
- **Good random codes:** Order codes and IDs use the browser's secure random generator.
- **No secrets in the code:** `.env` files are ignored by git, and none are committed.
- **No unsafe HTML:** No code that injects raw HTML into the page (`dangerouslySetInnerHTML`, `innerHTML`, `eval`).
- **Safe redirect:** The `?shop=` redirect only accepts simple shop names, so it can't be used to send people to other websites.

**Problems, ordered by when they bite**

| # | Problem | When it matters | Fix |
|---|---|---|---|
| S1 | Kitchen board has no login (finding 3) | The day Stage 2 goes live | Email-code login and per-shop database rules (RLS), shipped together |
| S2 | Order links can be guessed (finding 4) | Stage 2 | Long random secret in the link |
| S3 | Date, time slot, minimum order, "paused" and "daily limit" are only checked in the browser | Stage 2 | Check them all again on the server, as the spec plans (`Server Actions`) |
| S4 | Library security holes (finding 6) | Now, and especially Stage 2 | Upgrade `next` and `zod` |
| S5 | No browser security headers. Without them, other sites can embed your pages in a frame to trick users | Before going live | Add `headers()` to `next.config.ts` (frame blocking, a content security policy) |
| S6 | Offer links block `http…` but not `javascript:` (`lib/schemas.ts:44`) | Low. React 19 already blocks these links | Only allow links that start with `/` |
| S7 | Payment can be marked "paid" with any amount, even more than the order total (`lib/repo/demo.ts:136`) | Stage 2 | Reject amounts above the order total |

---

## 5. Architecture and the subdomain plan

# ADR-001: How each bakery gets its own web address

**Status:** Proposed · **Date:** 7 Dec 2026 · **Deciders:** you (product owner)

## Context
You want one main site, `{platform}.in`, and each bakery on its own subdomain, like `beurre.{platform}.in`, maybe later on its own domain too. Today:
- Shops only work at `/s/<shop>`. `middleware.ts` only handles `?shop=<shop>`.
- Shops are code files in `tenants/`, so adding a bakery means a code change and a redeploy.
- Orders live in the customer's browser.
- The planning brief already asks for a "host → shop" lookup (`getShopByDomain`) that doesn't exist yet.

Your business plan (₹1,500 a month per shop) needs hosting to cost close to ₹0 per shop.

## Decision
Use **one app** for all shops. A small piece of code, the middleware, looks at the web address and quietly shows the right shop.

**Option A — Recommended: one app, wildcard subdomains.** Middleware reads the address, finds the shop and rewrites it inside the app to `/s/<shop>/...`.

| Dimension | Assessment |
|---|---|
| Complexity | Low: one middleware change plus one hosting setting |
| Cost | About ₹0 per shop (one deployment on Vercel) |
| Scalability | Fine for hundreds of shops |
| Team familiarity | High: it reuses all current code |

- **Pros:** One codebase. Every fix reaches every shop at once. Matches your spec.
- **Cons:** One bad deploy affects all shops, so automatic tests matter (finding 13).

**Option B: a separate deployment per bakery.**
- **Pros:** Each bakery is fully separate.
- **Cons:** N copies to update, N bills and N chances to forget one. Rejected.

**Option C: keep paths only (`{platform}.in/s/beurre`).**
- **Pros:** Zero work.
- **Cons:** Weaker branding for the bakery, and it's harder for each bakery to show up separately in Google.

## Consequences and what to build (in order)

1. **Middleware:** map `<shop>.{platform}.in` and, later, custom domains to the shop.
   - Keep `?shop=` for local testing.
   - Redirect old `/s/<shop>` links to the subdomain, so each page has one "main address" (SEO).
   - Never treat `www`, `app` or `api` as shop names.
2. **Shop lookup:** add `getShopByDomain()` to `ShopRepository`, as the brief asks.
3. **Move shop data into the database** (Supabase `shops` table). Then onboarding a bakery is filling in a form, not a code change and redeploy. Keep the Zod checks when loading.
4. **Stage 2 bundle, released together:**
   - shared database for orders
   - kitchen login
   - per-shop database rules (RLS)
   - server-side checks
   - unguessable order links
   - photo storage
5. **Hosting:** a wildcard domain on Vercel (`*.{platform}.in`) with automatic HTTPS.
6. **Keep the browser-only mode** for sales demos, as it's useful offline.

**What becomes easier:** onboarding a shop in minutes, one bug fix for everyone, a Kochi bakery directory on the main site later.
**What becomes harder:** you need good automatic tests and careful releases, because every shop shares one app.

---

## 6. Accessibility (WCAG 2.1 AA)

**Standard:** WCAG 2.1 AA · **Pages scanned at phone size:** home, both storefronts, menus, custom-cake, kitchen and order pages.

### Summary
**Issues found:** 7 · **Critical:** 1 · **Major:** 4 · **Minor:** 2

**Already good:**
- Animations stop for people who turn on "reduce motion".
- Every page has a page language set.
- All images have alt text.
- Every page has exactly one main heading.
- Keyboard focus is visible on the menu page.

| # | Issue | WCAG rule | Severity | Fix |
|---|---|---|---|---|
| A1 | Pale text is hard to read. 23–28 spots on menu and home pages, for example accent text `#C2593F` on cream is only 4.2:1, and faded brown on Beurre is 3.9:1 | 1.4.3 Contrast | 🟡 Major | Don't use `text-ink/60` or `/65` for small text, and darken the accent colours a little. Add an automatic contrast test for faded text too |
| A2 | Category filter buttons claim to be "tabs" but aren't built as tabs (`components/menu/MenuFilters.tsx:45`). Screen readers get confused | 4.1.2 Name, Role, Value | 🔴 Critical | Remove `role="tablist"` and use `aria-pressed` on the buttons |
| A3 | Pop-ups (checkout, product sheet, tray) don't move keyboard focus into themselves or keep it there. Keyboard users end up "behind" the pop-up | 2.4.3 Focus Order | 🟡 Major | Focus the first field when a pop-up opens, keep Tab inside it, and return focus when it closes |
| A4 | The tray button's screen-reader name differs from the words shown on it (`aria-label="View tray (0 items)"`) | 2.5.3 Label in Name | 🟡 Major | Make the label start with the same words that are shown |
| A5 | Scrolling banners move forever with no pause button | 2.2.2 Pause, Stop, Hide | 🟡 Major | Add a pause button, or pause the banner on hover or focus |
| A6 | Text inputs remove the focus outline (`focus:outline-none`, 5 forms) and rely on a thin border change | 2.4.7 Focus Visible | 🟢 Minor | Use a visible `focus-visible:ring-2` |
| A7 | Very small text (10–11px) in several places | 1.4.4 Resize text | 🟢 Minor | Use at least 12px for anything people need to read |

**Not tested:** real screen readers (VoiceOver or TalkBack) and zooming to 200%. Please try the checkout once with TalkBack on an Android phone.

---

## 7. Search engines (SEO), technical check

> The site isn't online yet, so I checked the code and the locally built pages. Keyword and competitor research needs a live address, so that can come later.

**Executive summary:**
- **Biggest strength:** Menu items are already in the page's HTML, so Google can read them, and each shop has its own title and description.
- **Biggest gaps:** There is no sitemap, robots file, Google "bakery" info or link-preview info. Private pages like the kitchen board can also be indexed.
- **Overall:** It needs work, but every fix is quick.

| Check | Status | Details |
|---|---|---|
| Menu text visible to Google | ✅ Pass | Product names are in the HTML before any JavaScript runs |
| Unique title and description per shop | ⚠️ Warning | The shop's home, menu, custom-cake, kitchen and order pages all share the **same** title and description |
| `robots.txt` | ❌ Fail | Returns "not found" (404) |
| Sitemap | ❌ Fail | Returns "not found" (404) |
| Main-address tag (canonical) | ❌ Fail | Missing. With subdomains, every page will exist at two addresses (`beurre.{platform}.in` and `{platform}.in/s/beurre`), which Google treats as duplicates |
| Google business info (JSON-LD "Bakery") | ❌ Fail | Missing. This is what puts address, hours, rating and menu into Google results and Maps |
| WhatsApp and Instagram link previews (Open Graph) | ❌ Fail | Missing. Shared links show no picture or proper title, which matters because sharing on WhatsApp is the main way people will spread these links |
| Kitchen and order pages hidden from Google | ❌ Fail | Not marked "noindex". The kitchen board and customers' order pages could appear in Google |
| Demo shops hidden from Google | ⚠️ Warning | The `eroor-demo` and `beurre-de-vanille` demos can be indexed |
| Mobile set-up | ✅ Pass | The phone viewport setting is correct |
| Images | ⚠️ Warning | Plain `<img>` tags at full size. `next/image` would serve smaller images to phones |
| HTTPS | — | Will come from Vercel once the site is live |

### Quick wins (this week)
1. Give each page its own title, for example "Menu – Beurre de Vanille, Eroor" and "Custom cakes – …". *Impact: high · Effort: 1 hour*
2. Add `noindex` to the kitchen, order and demo pages. *High · 30 min*
3. Add `app/robots.ts` and `app/sitemap.ts`, which list each shop's pages. *High · 1–2 hours*
4. Add Open Graph tags (title, description, hero picture) for good WhatsApp previews. *High · 1 hour*

### Planned work (this quarter)
1. Add Google "Bakery" business info (`LocalBusiness`/`Bakery` JSON-LD) built from each shop's config: address, hours, phone, rating and menu. *High · half a day*
2. Add main-address (canonical) tags plus redirects once subdomains go live. *High · depends on the ADR above*
3. Build a "Kochi bakeries" directory page on the main site that links to every shop. It helps every shop rank. *Medium · several days*
4. Switch images to `next/image`. *Medium · half a day*

---

## 8. Tech debt list (priority = (impact + risk) × (6 − effort))

| Rank | Item | Type | Impact | Risk | Effort | Priority |
|---|---|---|---|---|---|---|
| 1 | Remove the real bakery's details from the demo | Docs/data | 3 | 5 | 1 | **40** |
| 2 | Remove the false "photo attached" text and catch storage-full errors | Code | 3 | 4 | 1 | **35** |
| 3 | Add automatic tests on GitHub (CI) | Infrastructure | 3 | 4 | 1 | **35** |
| 4 | Add a "noindex" tag to private pages and give each page its own title | SEO | 3 | 3 | 1 | **30** |
| 5 | Fix the brown box animation colours | Code | 2 | 3 | 1 | **25** |
| 6 | One shared phone-number cleaner | Code | 2 | 3 | 1 | **25** |
| 7 | Fix the menu filter buttons, pop-up focus and pale text | Code | 3 | 3 | 2 | **24** |
| 8 | Upgrade `next` and `zod` | Dependency | 2 | 4 | 2 | **24** |
| 9 | Subdomain middleware and `getShopByDomain` | Architecture | 5 | 3 | 3 | **24** |
| 10 | Make the rule book (`AGENTS.md`) and README match the code | Docs | 2 | 2 | 1 | **20** |
| 11 | Remove 2 unused libraries | Dependency | 1 | 2 | 1 | **15** |
| 12 | Replace the retiring `next lint` command | Dependency | 1 | 2 | 1 | **15** |
| 13 | Split the 4 big files | Code | 2 | 2 | 3 | **12** |
| 14 | Stage 2 bundle (database, login, server checks, secret links, photos) | Architecture | 5 | 5 | 5 | **10** (biggest job, but it blocks going live) |

> Note: #14 scores low only because it is a big job. It is still **required** before the first paying bakery.

**Suggested plan**
- **Week 1 (quick fixes, alongside sales demos):** ranks 1–6 and 10–12. Roughly one or two days in total.
- **Weeks 2–3:** accessibility fixes (7), library upgrades (8), the remaining SEO basics, and splitting the big files when you next touch them (13).
- **When bakery #1 says yes:** subdomains (9) plus the full Stage 2 bundle (14), released together.

---

## 9. What I did not check
- Real screen readers and 200% zoom (only automatic scanning and keyboard Tab order were checked).
- Keyword research and competitors (this needs the live site address).
- Performance on a real phone over a slow network.
- The 21 product photos (skipped in the map; only their file sizes were checked: 1.1 MB and 684 KB per shop).
- Supabase, login and server code, because they don't exist yet.
