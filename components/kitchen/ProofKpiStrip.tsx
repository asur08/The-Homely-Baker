'use client';

import { useMemo } from 'react';
import { formatInr } from '@/lib/format';
import { computeProofMetrics } from '@/lib/proof';
import type { Enquiry, Order } from '@/lib/types';
import { NumberTicker } from '@/components/ui/NumberTicker';

interface ProofKpiStripProps {
  orders: Order[];
  enquiries: Enquiry[];
}

/**
 * 2x2 mobile-first / 4-column desktop culinary ledger KPI strip with tabular figures
 * and subtle Magic UI NumberTicker settle.
 */
export function ProofKpiStrip({ orders, enquiries }: ProofKpiStripProps) {
  const metrics = useMemo(() => computeProofMetrics(orders, enquiries), [orders, enquiries]);

  return (
    <section
      data-testid="proof-kpi-strip"
      aria-label="Kitchen proof metrics"
      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
    >
      <div className="rounded-[var(--radius-card)] border border-ink/15 bg-cream p-4">
        <p className="text-xs font-semibold tracking-wider text-ink/70 uppercase">Confirmed Orders</p>
        <p data-testid="kpi-confirmed-count" className="mt-2 font-display text-2xl font-bold tabular-nums text-ink sm:text-3xl">
          <NumberTicker value={metrics.confirmedCount} />
        </p>
        <p className="mt-1 text-sm text-ink/75 tabular-nums">
          {metrics.pendingNewCount} awaiting WhatsApp
        </p>
      </div>

      <div className="rounded-[var(--radius-card)] border border-ink/15 bg-butter/45 p-4">
        <p className="text-xs font-semibold tracking-wider text-ink/70 uppercase">Confirmed ₹</p>
        <p data-testid="kpi-confirmed-paise" className="mt-2 font-display text-2xl font-bold tabular-nums text-ink sm:text-3xl">
          <NumberTicker value={metrics.bookedPaise} format={(v) => formatInr(Math.round(v))} />
        </p>
        <p className="mt-1 text-sm text-ink/75">Booked value</p>
      </div>

      <div className="rounded-[var(--radius-card)] border border-ink/15 bg-cream p-4">
        <p className="text-xs font-semibold tracking-wider text-ink/70 uppercase">Paid ₹</p>
        <p data-testid="kpi-paid-paise" className="mt-2 font-display text-2xl font-bold tabular-nums text-success-ink sm:text-3xl">
          <NumberTicker value={metrics.collectedPaise} format={(v) => formatInr(Math.round(v))} />
        </p>
        <p className="mt-1 text-sm text-ink/75">Collected</p>
      </div>

      <div className="rounded-[var(--radius-card)] border border-ink/15 bg-cream p-4">
        <p className="text-xs font-semibold tracking-wider text-ink/70 uppercase">Enquiry Conv.</p>
        <p data-testid="kpi-conversion-pct" className="mt-2 font-display text-2xl font-bold tabular-nums text-ink sm:text-3xl">
          <NumberTicker value={metrics.conversionPct} format={(v) => `${Math.round(v)}%`} />
        </p>
        <p className="mt-1 text-sm text-ink/75 tabular-nums">
          {metrics.wonEnquiryCount}/{metrics.enquiryCount} won
        </p>
      </div>
    </section>
  );
}
