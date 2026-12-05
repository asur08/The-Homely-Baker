'use client';

import { useMemo } from 'react';
import { formatInr } from '@/lib/format';
import { computeProofMetrics } from '@/lib/proof';
import type { Enquiry, Order } from '@/lib/types';

interface ProofKpiStripProps {
  orders: Order[];
  enquiries: Enquiry[];
}

/**
 * 2x2 mobile-first KPI strip showing confirmed orders, confirmed INR, paid INR, and enquiry conversion.
 */
export function ProofKpiStrip({ orders, enquiries }: ProofKpiStripProps) {
  const metrics = useMemo(() => computeProofMetrics(orders, enquiries), [orders, enquiries]);

  return (
    <section
      data-testid="proof-kpi-strip"
      aria-label="Kitchen proof metrics"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
    >
      <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-3">
        <p className="text-[11px] font-semibold text-ink/65">Confirmed Orders</p>
        <p data-testid="kpi-confirmed-count" className="mt-1 font-display text-2xl font-bold text-ink">
          {metrics.confirmedCount}
        </p>
        <p className="mt-0.5 text-[11px] text-ink/65">
          {metrics.pendingNewCount} awaiting WhatsApp
        </p>
      </div>

      <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-primary p-3">
        <p className="text-[11px] font-semibold text-ink/75">Confirmed ₹</p>
        <p data-testid="kpi-confirmed-paise" className="mt-1 font-display text-2xl font-bold text-ink">
          {formatInr(metrics.bookedPaise)}
        </p>
        <p className="mt-0.5 text-[11px] text-ink/75">Booked value</p>
      </div>

      <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-3">
        <p className="text-[11px] font-semibold text-ink/65">Paid ₹</p>
        <p data-testid="kpi-paid-paise" className="mt-1 font-display text-2xl font-bold text-success">
          {formatInr(metrics.collectedPaise)}
        </p>
        <p className="mt-0.5 text-[11px] text-ink/65">Collected</p>
      </div>

      <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-3">
        <p className="text-[11px] font-semibold text-ink/65">Enquiry Conv.</p>
        <p data-testid="kpi-conversion-pct" className="mt-1 font-display text-2xl font-bold text-ink">
          {metrics.conversionPct}%
        </p>
        <p className="mt-0.5 text-[11px] text-ink/65">
          {metrics.wonEnquiryCount}/{metrics.enquiryCount} won
        </p>
      </div>
    </section>
  );
}
