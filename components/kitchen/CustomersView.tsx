'use client';

import { useMemo, useState } from 'react';
import { MessageCircle, Search } from 'lucide-react';
import { buildCustomerList, isRepeatCustomer } from '@/lib/customers';
import { formatInr } from '@/lib/format';
import { upcomingOccasions } from '@/lib/occasions';
import { toWhatsAppNumber } from '@/lib/phone';
import type { Enquiry, Order, Product, ShopConfig } from '@/lib/types';
import { UpcomingOccasions } from '@/components/kitchen/UpcomingOccasions';

interface CustomersViewProps {
  shop: ShopConfig;
  orders: Order[];
  enquiries: Enquiry[];
  products: Product[];
  /** Today in IST (YYYY-MM-DD). */
  today: string;
}

const dayText = (date: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );

/** Customers tab: everyone who ordered or asked, how often, how much, and upcoming occasions. */
export function CustomersView({ shop, orders, enquiries, products, today }: CustomersViewProps) {
  const [query, setQuery] = useState('');
  const [repeatOnly, setRepeatOnly] = useState(false);
  const customers = useMemo(() => buildCustomerList(orders, enquiries, products), [orders, enquiries, products]);
  const upcoming = useMemo(() => upcomingOccasions(orders, today, shop.name), [orders, today, shop.name]);
  const repeatCount = customers.filter(isRepeatCustomer).length;

  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  const matches = (name: string, phone: string) =>
    !q || name.toLowerCase().includes(q) || (digits !== '' && phone.includes(digits));
  const shown = customers.filter((c) => (!repeatOnly || isRepeatCustomer(c)) && matches(c.name, c.whatsapp));

  return (
    <div data-testid="customers-view" className="space-y-4">
      <UpcomingOccasions items={upcoming} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink/75">
          {customers.length} {customers.length === 1 ? 'customer' : 'customers'} · {repeatCount} came back more than once
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <span className="sr-only">Search customers</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/60" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name or number"
              className="w-44 rounded-full border border-ink/20 bg-cream py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-ink/55 focus:border-ink focus:outline-none"
            />
          </label>
          <button
            type="button"
            aria-pressed={repeatOnly}
            onClick={() => setRepeatOnly((v) => !v)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
              repeatOnly ? 'border-ink bg-ink text-cream' : 'border-ink/20 bg-cream text-ink'
            }`}
          >
            Repeat customers
          </button>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-ink/20 bg-butter/30 p-6 text-center text-xs text-ink/75">
          {customers.length === 0 ? 'Your customers will appear here after the first order.' : 'No customers match.'}
        </div>
      ) : (
        <ul className="space-y-2">
          {shown.map((c) => (
            <li
              key={c.key}
              data-testid="customer-row"
              className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-3"
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                  {c.name}
                  {isRepeatCustomer(c) && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-ink">Regular</span>
                  )}
                </p>
                <p className="text-[11px] text-ink/75">
                  {c.orderCount} {c.orderCount === 1 ? 'order' : 'orders'} · {formatInr(c.totalSpentPaise)} spent
                  {c.lastOrderDate && ` · last ${dayText(c.lastOrderDate)}`}
                  {c.enquiryCount > 0 && ` · ${c.enquiryCount} ${c.enquiryCount === 1 ? 'enquiry' : 'enquiries'}`}
                </p>
                {c.favouriteItem && <p className="text-[11px] text-ink/75">Favourite: {c.favouriteItem}</p>}
              </div>
              <a
                href={`https://wa.me/${toWhatsAppNumber(c.whatsapp)}?text=${encodeURIComponent(`Hi ${c.name.split(' ')[0]}! This is ${shop.name}.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp ${c.name}`}
                className="inline-flex items-center gap-1 rounded-full border border-ink/20 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-butter"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                WhatsApp
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
