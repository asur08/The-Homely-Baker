'use client';

import { BellRing, CheckCircle2, IndianRupee, ShieldCheck } from 'lucide-react';
import { advanceFor } from '@/lib/advance';
import { formatDayDate, formatInr } from '@/lib/format';
import type { Order, Product, ShopConfig } from '@/lib/types';
import { OrderLinesReceipt } from '@/components/checkout/OrderLinesReceipt';

interface DemoSuccessNoteProps {
  shop: ShopConfig;
  products: Product[];
  order: Order;
  onClose: () => void;
}

/**
 * What a sample storefront (lib/baker-demos.ts) shows after "Place order": the receipt the
 * customer would get, and the UPI advance step the baker would see, with nothing sent or saved.
 */
export function DemoSuccessNote({ shop, products, order, onClose }: DemoSuccessNoteProps) {
  const { advancePaise, balancePaise } = advanceFor(shop, order.totalPaise);
  const percent = shop.advancePercent ?? 0;
  const slotLabel =
    order.slotId === null ? 'To be confirmed' : (shop.slots.find((s) => s.id === order.slotId)?.label ?? order.slotId);

  return (
    <div className="space-y-4" data-testid="demo-success">
      <div className="flex flex-col items-center rounded-[var(--radius-tile)] border border-success/30 bg-primary/40 px-4 py-4 text-center">
        <CheckCircle2 className="h-8 w-8 text-success" />
        <p className="mt-2 text-xs font-semibold text-success-ink">Sample order · nothing was sent</p>
        <p className="mt-1 font-display text-2xl font-bold tracking-wide text-ink">{order.code}</p>
        <p className="mt-1 text-xs text-ink/75">
          {formatDayDate(order.fulfilDate)} · {slotLabel}
        </p>
      </div>

      <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-3.5">
        <OrderLinesReceipt
          shop={shop}
          products={products}
          lines={order.lines}
          subtotalPaise={order.subtotalPaise}
          deliveryPaise={order.deliveryPaise}
          totalPaise={order.totalPaise}
        />
      </div>

      {percent > 0 && (
        <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-butter/50 p-3.5 text-sm text-ink">
          <p className="flex items-center gap-2 font-semibold">
            <IndianRupee className="h-4 w-4 flex-none text-accent" aria-hidden="true" />
            {percent}% advance by UPI: {formatInr(advancePaise)}
          </p>
          <p className="mt-1 text-xs text-ink/75">
            Balance {formatInr(balancePaise)} on pickup or delivery.
          </p>
          <ul className="mt-2.5 space-y-1.5 text-xs text-ink/80">
            <li className="flex gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-none text-success" aria-hidden="true" />
              The customer pays straight into your own UPI. No commission is taken.
            </li>
            <li className="flex gap-2">
              <BellRing className="mt-0.5 h-3.5 w-3.5 flex-none text-success" aria-hidden="true" />
              They tap &ldquo;I&rsquo;ve paid&rdquo;, and the order shows in your kitchen with the date locked in.
            </li>
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={onClose}
        className="w-full rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream hover:opacity-95"
      >
        Back to menu
      </button>
    </div>
  );
}
