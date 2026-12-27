'use client';

import { useState } from 'react';
import { pushToast } from '@/components/ui/ToastStack';
import { formatInr } from '@/lib/format';
import { groupUpiReference } from '@/lib/payment-report';
import { getOrderRepository } from '@/lib/repo';
import type { Order } from '@/lib/types';

const STAGE_LABEL = { deposit: 'advance', balance: 'balance', full: 'full amount' } as const;

/**
 * The customer's "I've paid" report on a kitchen order card. The reference is only what they
 * typed: the baker looks for it in their own bank or UPI app, then taps "Found it" (records the
 * payment) or "Can't find it" (nothing is marked paid, and the customer is told).
 */
export function PaymentReportCheck({ slug, order }: { slug: string; order: Order }) {
  const [busy, setBusy] = useState(false);
  const report = order.paymentReport;
  if (!report || report.state !== 'waiting' || order.status === 'cancelled') return null;

  const run = async (found: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const repo = getOrderRepository();
      if (found) {
        await repo.confirmPaymentReport(slug, order.id, report.id);
        pushToast(report.stage === 'deposit' ? 'Advance recorded' : 'Paid in full — recorded', 'success');
      } else {
        await repo.dismissPaymentReport(slug, order.id, report.id);
        pushToast('Marked as not found. The customer will see it on their order page.', 'info');
      }
    } catch (e) {
      pushToast(e instanceof Error ? e.message : 'Action failed', 'accent');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid="payment-report-check"
      className="space-y-2.5 rounded-[var(--radius-tile)] border border-[#E8C35A] bg-[#FFF6D6] px-3.5 py-3 text-sm text-ink"
    >
      <p className="font-bold">
        Customer says they paid the {STAGE_LABEL[report.stage]}: {formatInr(report.amountPaise)}
      </p>
      <p>
        Ref <span className="font-mono font-semibold">{groupUpiReference(report.reference)}</span>
        {report.payerName ? <> · Name: {report.payerName}</> : null}
      </p>
      <p className="text-sm text-ink/75">
        Search the last 4 digits in your bank or UPI app. Hand over the order only after the money shows there.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} onClick={() => void run(true)} className="k-btn min-h-11 px-4 text-sm">
          Found it, mark paid
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(false)}
          className="k-btn-quiet min-h-11 px-4 text-sm"
        >
          Can&apos;t find it
        </button>
      </div>
    </div>
  );
}

/** How many orders have a payment waiting for the baker to check. */
export function countPaymentsToCheck(orders: Order[]): number {
  return orders.filter((o) => o.paymentReport?.state === 'waiting' && o.status !== 'cancelled').length;
}
