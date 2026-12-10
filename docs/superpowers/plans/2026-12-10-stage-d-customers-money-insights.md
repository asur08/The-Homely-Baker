# Stage D: customers, money and insights (as built)

Roadmap: `docs/superpowers/specs/2026-12-10-launch-roadmap.md`, Stage D, plus the owner's
per-shop analytics request (bakers see best and worst sellers, seasons, margins, repeat
customers; customers see only a "Bestseller" tag).

## Decisions

- **Reminders live on the order** (`Order.reminder`, inside `orders.details`), not in a table.
  Only saved with `consent: true`. Shown from the year after the original date, in the 14 days
  before it, deduplicated per phone + person + kind + month-day. Cancelled orders never remind.
  29 February falls on the 28th in other years.
- **Months count by fulfil (hand-over) date.** We do not record payment dates, so "collected"
  is money paid on orders handed over that month.
- **Item costs are private.** `products.details` is publicly readable, so costs live in the
  staff-only `product_costs` table. Expenses in staff-only `expenses`.
- **Bestseller rule** (`lib/bestsellers.ts`, mirrored by `get_bestsellers()`): orders placed in
  the last 90 days, not cancelled, at least 3 units, top 3, ties by product id. Returns ids only.
- **Box revenue** is shared between a box's items by count (last item takes the rounding).
- **CSV** cells that start with `= + - @` (and are not numbers) get a leading `'` so a
  spreadsheet never runs a customer's name as a formula.
- Demo mode keeps expenses and costs in the browser (`expenses:<slug>`, `costs:<slug>`).

## Files

- Logic: `lib/customers.ts`, `lib/occasions.ts`, `lib/money-report.ts`, `lib/bestsellers.ts`,
  `lib/insights/item-sales.ts`, `lib/insights/shop-insights.ts`.
- Data: `lib/repo/business-types.ts`, `demo-business.ts`, `supabase-business.ts`,
  `getBusinessRepository()`; `OrderRepository.listBestsellers`; migration `0010`.
- Screens: `components/kitchen/{CustomersView,UpcomingOccasions,MoneyView,ExpenseForm,InsightsView,InsightBars,CostEditor,StatTile,useBusinessBook}`,
  `components/checkout/ReminderFields.tsx`, bestseller badge in `components/menu/ProductCard.tsx`.
- Tests: `tests/stage-d-insights.test.ts`, `tests/stage-d-smoke.test.tsx`,
  `tests/db-books-and-bestsellers.test.ts`, `tests/preloader-reduced-motion.test.tsx`.

## Not done here

- Payment dates per instalment (would let "collected" follow the day money arrived).
- Live mode not yet tried against a real Supabase project (Stage E).
