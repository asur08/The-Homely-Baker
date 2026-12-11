'use client';

import { useMemo, useState } from 'react';
import { Download, MessageCircle, Trash2 } from 'lucide-react';
import { formatInr } from '@/lib/format';
import { buildMonthReport, monthLabel, monthOf, monthReportCsv, reportMonths } from '@/lib/money-report';
import { toWhatsAppNumber } from '@/lib/phone';
import type { Enquiry, Order, Product, ShopConfig } from '@/lib/types';
import { ExpenseForm } from '@/components/kitchen/ExpenseForm';
import { StatTile } from '@/components/kitchen/StatTile';
import type { BusinessBook } from '@/components/kitchen/useBusinessBook';

interface MoneyViewProps {
  shop: ShopConfig;
  orders: Order[];
  enquiries: Enquiry[];
  products: Product[];
  book: BusinessBook;
  /** Today in IST (YYYY-MM-DD). */
  today: string;
}

const dayText = (date: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

function downloadCsv(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Money tab: one month's takings, money still owed, expenses and profit, with a CSV download. */
export function MoneyView({ shop, orders, enquiries, products, book, today }: MoneyViewProps) {
  const currentMonth = monthOf(today);
  const [month, setMonth] = useState(currentMonth);
  const months = useMemo(() => reportMonths(orders, book.expenses, currentMonth), [orders, book.expenses, currentMonth]);
  const report = useMemo(
    () => buildMonthReport(month, { orders, enquiries, expenses: book.expenses, products }),
    [month, orders, enquiries, book.expenses, products],
  );
  const defaultDay = month === currentMonth ? today : `${month}-01`;

  return (
    <div data-testid="money-view" className="space-y-4">
      <h2 className="font-heading text-lg font-semibold text-ink">Money</h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm font-semibold text-ink">
          Month
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-full border border-ink/20 bg-cream px-3 py-1.5 text-sm text-ink focus:border-ink focus:outline-none"
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => downloadCsv(`${shop.slug}-money-${month}.csv`, monthReportCsv(report, shop.name))}
          className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-cream px-3 py-1.5 text-sm font-semibold text-ink hover:bg-butter"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download CSV
        </button>
      </div>

      <section aria-label={`Money in ${report.label}`} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatTile label="Orders" value={String(report.orderCount)} hint={`${report.cancelledCount} cancelled`} testId="money-orders" />
        <StatTile label="Money booked" value={formatInr(report.bookedPaise)} hint="Confirmed orders" testId="money-booked" />
        <StatTile label="Money collected" value={formatInr(report.collectedPaise)} hint={`${formatInr(report.balanceDuePaise)} still to collect`} testId="money-collected" />
        <StatTile
          label="Profit"
          tone="primary"
          value={formatInr(report.profitPaise)}
          hint={`Collected minus ${formatInr(report.expensesPaise)} expenses`}
          testId="money-profit"
        />
      </section>
      <p className="text-sm text-ink/75">Orders count in the month they are handed over.</p>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-2 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-4">
          <h3 className="font-heading text-base font-semibold text-ink">
            Deposits still owed · {formatInr(report.depositsOwedPaise)}
          </h3>
          {report.depositsOwed.length === 0 ? (
            <p className="text-sm text-ink/75">Nobody owes a deposit this month.</p>
          ) : (
            <ul className="divide-y divide-ink/10">
              {report.depositsOwed.map((d) => (
                <li key={d.orderId} data-testid="deposit-owed" className="flex items-center justify-between gap-2 py-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">{d.customerName}</p>
                    <p className="text-sm text-ink/75">
                      {d.code} · {dayText(d.fulfilDate)} · owes {formatInr(d.owedPaise)}
                    </p>
                  </div>
                  <a
                    href={`https://wa.me/${toWhatsAppNumber(d.whatsapp)}?text=${encodeURIComponent(
                      `Hi ${d.customerName.split(' ')[0]}! A gentle reminder from ${shop.name}: the deposit of ${formatInr(d.owedPaise)} for order ${d.code} is still due. Thank you!`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Remind ${d.customerName} on WhatsApp`}
                    className="inline-flex items-center gap-1 rounded-full border border-ink/20 px-2.5 py-1 text-xs font-semibold text-ink hover:bg-butter"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Remind
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-2 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-4">
          <h3 className="font-heading text-base font-semibold text-ink">Best sellers</h3>
          {report.bestSellers.length === 0 ? (
            <p className="text-sm text-ink/75">No items sold this month yet.</p>
          ) : (
            <ol className="space-y-1 text-sm text-ink">
              {report.bestSellers.map((s, i) => (
                <li key={s.productId} className="flex justify-between gap-2">
                  <span>
                    {i + 1}. {s.name}
                  </span>
                  <span className="text-ink/75">
                    {s.qty} sold · {formatInr(s.revenuePaise)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="space-y-3 rounded-[var(--radius-card)] border border-ink/15 bg-butter/40 p-4">
        <h3 className="font-heading text-base font-semibold text-ink">
          Expenses · {formatInr(report.expensesPaise)}
        </h3>
        <ExpenseForm key={month} defaultDay={defaultDay} onAdd={book.addExpense} />
        {report.expenses.length === 0 ? (
          <p className="text-sm text-ink/75">No expenses for {report.label} yet.</p>
        ) : (
          <ul className="divide-y divide-ink/10 rounded-[var(--radius-tile)] bg-cream px-3">
            {report.expenses.map((e) => (
              <li key={e.id} data-testid="expense-row" className="flex items-center justify-between gap-2 py-2 text-sm text-ink">
                <span>
                  {dayText(e.day)} · {e.item}
                </span>
                <span className="flex items-center gap-2">
                  {formatInr(e.amountPaise)}
                  <button
                    type="button"
                    onClick={() => void book.deleteExpense(e.id)}
                    aria-label={`Remove ${e.item}`}
                    className="rounded-full p-1 text-ink/70 hover:bg-butter hover:text-ink"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
