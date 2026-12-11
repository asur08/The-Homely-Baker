'use client';

import { useMemo, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { formatInr } from '@/lib/format';
import type { ItemSales } from '@/lib/insights/item-sales';
import { computeShopInsights } from '@/lib/insights/shop-insights';
import type { Order, Product, ShopConfig } from '@/lib/types';
import { CostEditor } from '@/components/kitchen/CostEditor';
import { InsightBars } from '@/components/kitchen/InsightBars';
import { StatTile } from '@/components/kitchen/StatTile';
import type { BusinessBook } from '@/components/kitchen/useBusinessBook';

interface InsightsViewProps {
  shop: ShopConfig;
  orders: Order[];
  products: Product[];
  book: BusinessBook;
  /** Today in IST (YYYY-MM-DD). */
  today: string;
}

const RANGES: { label: string; days: number | null }[] = [
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
  { label: '1 year', days: 365 },
  { label: 'All time', days: null },
];

const card = 'space-y-3 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-4';

function ItemList({ items, empty }: { items: ItemSales[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-ink/75">{empty}</p>;
  return (
    <ol className="space-y-1.5">
      {items.map((s, i) => (
        <li key={s.productId} className="flex justify-between gap-2 text-sm text-ink">
          <span>
            {i + 1}. {s.name}
          </span>
          <span className="shrink-0 text-sm text-ink/75">
            {s.qty === 0 ? 'none sold' : `${s.qty} sold · ${formatInr(s.revenuePaise)}`}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Insights tab: what sells, when it sells, what earns most, and who comes back. Baker only. */
export function InsightsView({ shop, orders, products, book, today }: InsightsViewProps) {
  const [rangeDays, setRangeDays] = useState<number | null>(90);
  const insights = useMemo(
    () => computeShopInsights({ orders, products, shop, costs: book.costs, today, rangeDays }),
    [orders, products, shop, book.costs, today, rangeDays],
  );

  return (
    <div data-testid="insights-view" className="space-y-4">
      <h2 className="font-heading text-lg font-semibold text-ink">Insights</h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink/75">Only you see this page. Customers only ever see your top sellers.</p>
        <div role="group" aria-label="Time range" className="inline-flex rounded-full border border-ink/15 bg-butter/50 p-1">
          {RANGES.map((r) => (
            <button
              key={r.label}
              type="button"
              aria-pressed={rangeDays === r.days}
              onClick={() => setRangeDays(r.days)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${rangeDays === r.days ? 'bg-ink text-cream' : 'text-ink/80'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <section aria-label="Summary" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatTile label="Orders" value={String(insights.orderCount)} hint={formatInr(insights.revenuePaise)} testId="insights-orders" />
        <StatTile
          label="Repeat customers"
          tone="primary"
          value={`${insights.customers.repeatPct}%`}
          hint={`${insights.customers.repeat} of ${insights.customers.total} came back`}
          testId="insights-repeat"
        />
        <StatTile
          label="Cancelled"
          value={`${insights.cancelRatePct}%`}
          hint={`${insights.cancelledCount} orders · ${formatInr(insights.cancelledPaise)}`}
          testId="insights-cancelled"
        />
        <StatTile
          label="Busiest day"
          tone="butter"
          value={insights.busiestWeekday?.label ?? '—'}
          hint={insights.quietestWeekday ? `Quietest: ${insights.quietestWeekday.label}` : undefined}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={card}>
          <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-ink">
            <TrendingUp className="h-4 w-4 text-success" aria-hidden="true" />
            Best sellers
          </h3>
          <ItemList items={insights.topItems} empty="No sales in this time yet." />
        </section>
        <section className={card}>
          <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-ink">
            <TrendingDown className="h-4 w-4 text-accent" aria-hidden="true" />
            Slow sellers
          </h3>
          <ItemList items={insights.slowItems} empty="Everything is selling. Nice!" />
          <p className="text-sm text-ink/75">Try a fresh photo, a combo offer, or hide items nobody orders.</p>
        </section>
      </div>

      <section className={card}>
        <h3 className="font-heading text-base font-semibold text-ink">Busy and quiet times</h3>
        <InsightBars
          title="Orders per month, last 12 months"
          periods={insights.byMonth}
          highlightKey={insights.busiestMonth?.key}
          orientation="columns"
        />
        {insights.busiestMonth && (
          <p className="text-sm text-ink/80">
            Busiest: <strong>{insights.busiestMonth.label}</strong>
            {insights.quietestMonth && (
              <>
                {' '}
                · Quietest: <strong>{insights.quietestMonth.label}</strong>
              </>
            )}
          </p>
        )}
        <InsightBars
          title="Orders by day of the week"
          periods={insights.byWeekday}
          highlightKey={insights.busiestWeekday?.key}
          orientation="rows"
        />
      </section>

      <section className={card}>
        <h3 className="font-heading text-base font-semibold text-ink">Profit per item</h3>
        {insights.margins.length === 0 ? (
          <p className="text-sm text-ink/75">Type in what your items cost to make, and we&rsquo;ll show which earn you the most.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-ink">
              <thead className="text-sm text-ink/75">
                <tr>
                  <th className="py-1 pr-2 font-semibold">Item</th>
                  <th className="py-1 pr-2 font-semibold">Price</th>
                  <th className="py-1 pr-2 font-semibold">Cost</th>
                  <th className="py-1 pr-2 font-semibold">You keep</th>
                  <th className="py-1 font-semibold">Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {insights.margins.map((m) => (
                  <tr key={m.productId} data-testid="margin-row">
                    <td className="py-1.5 pr-2 font-semibold">{m.name}</td>
                    <td className="py-1.5 pr-2">{formatInr(m.pricePaise)}</td>
                    <td className="py-1.5 pr-2">{formatInr(m.costPaise)}</td>
                    <td className="py-1.5 pr-2">
                      {formatInr(m.marginPaise)} ({m.marginPct}%)
                    </td>
                    <td className="py-1.5">{formatInr(m.profitPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {insights.missingCosts.length > 0 && (
          <p className="text-sm text-ink/75">{insights.missingCosts.length} items have no cost yet.</p>
        )}
        <CostEditor products={products} costs={book.costs} onSave={book.setCost} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={card}>
          <h3 className="font-heading text-base font-semibold text-ink">Regulars</h3>
          {insights.customers.top.length === 0 ? (
            <p className="text-sm text-ink/75">No one has ordered twice yet.</p>
          ) : (
            <ol className="space-y-1.5 text-sm text-ink">
              {insights.customers.top.map((c) => (
                <li key={c.key} className="flex justify-between gap-2">
                  <span>{c.name}</span>
                  <span className="text-sm text-ink/75">
                    {c.orderCount} orders · {formatInr(c.totalSpentPaise)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className={card}>
          <h3 className="font-heading text-base font-semibold text-ink">How full your slots get</h3>
          {insights.slots.length === 0 ? (
            <p className="text-sm text-ink/75">Your shop has no time slots.</p>
          ) : (
            <ul className="space-y-1.5 text-sm text-ink">
              {insights.slots.map((s) => (
                <li key={s.slotId} className="flex justify-between gap-2">
                  <span>{s.label}</span>
                  <span className="text-sm text-ink/75">
                    {s.avgFillPct}% full on average · full on {s.fullDays} {s.fullDays === 1 ? 'day' : 'days'}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {insights.fullWeekdays.length > 0 && (
            <p className="text-sm text-ink/80">
              Slots run out most on <strong>{insights.fullWeekdays[0].label}s</strong>. Think about adding a slot that day.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
