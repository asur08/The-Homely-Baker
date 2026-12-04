'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, MessageCircle } from 'lucide-react';
import { pushToast } from '@/components/ui/ToastStack';
import type { Order, OrderStatus, PaymentStatus } from '@/lib/types';

interface OrderCardActionsProps {
  shopSlug: string;
  order: Order;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<boolean | void>;
  onUpdatePayment: (orderId: string, paymentStatus: PaymentStatus, paidPaise: number) => Promise<void>;
}

const NEXT_STATUS: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  new: { next: 'confirmed', label: 'Confirm order' },
  confirmed: { next: 'preparing', label: 'Start preparing' },
  preparing: { next: 'ready', label: 'Mark ready' },
  ready: { next: 'handed', label: 'Mark handed' },
};

function customerWhatsAppUrl(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

/**
 * Status progression, payment toggles, customer WhatsApp/status links, and inline cancel for OrderCard.
 */
export function OrderCardActions({
  shopSlug,
  order,
  onUpdateStatus,
  onUpdatePayment,
}: OrderCardActionsProps) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);

  const nextStep = NEXT_STATUS[order.status];
  const canCancel = order.status !== 'cancelled' && order.status !== 'handed';

  const runAction = async (fn: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Action failed', 'accent');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-t border-ink/10 pt-3">
        {nextStep && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction(() => onUpdateStatus(order.id, nextStep.next))}
            className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-cream disabled:opacity-50"
          >
            {nextStep.label}
          </button>
        )}

        {order.status !== 'cancelled' &&
          order.paymentStatus === 'unpaid' &&
          order.depositPaise > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runAction(() =>
                  onUpdatePayment(order.id, 'deposit_paid', order.depositPaise),
                )
              }
              className="rounded-full border border-ink/20 bg-butter/70 px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
            >
              Mark Deposit Paid
            </button>
          )}

        {order.status !== 'cancelled' && order.paymentStatus !== 'paid' && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void runAction(() => onUpdatePayment(order.id, 'paid', order.totalPaise))
            }
            className="rounded-full bg-success px-3 py-1.5 text-xs font-semibold text-cream disabled:opacity-50"
          >
            Mark Paid
          </button>
        )}

        <a
          href={customerWhatsAppUrl(order.whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-full border border-ink/20 px-3 py-1.5 text-xs font-medium text-ink hover:bg-butter"
        >
          <MessageCircle className="h-3.5 w-3.5 text-success" />
          WhatsApp
        </a>

        <Link
          href={`/s/${shopSlug}/order/${order.code}`}
          className="inline-flex items-center gap-1 rounded-full border border-ink/20 px-3 py-1.5 text-xs font-medium text-ink hover:bg-butter"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Order page
        </Link>

        {canCancel && !confirmCancel && (
          <button
            type="button"
            onClick={() => setConfirmCancel(true)}
            className="ml-auto rounded-full px-2.5 py-1.5 text-xs font-semibold text-accent hover:bg-accent/10"
          >
            Cancel
          </button>
        )}
      </div>

      {confirmCancel && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-tile)] border border-accent/30 bg-accent/10 px-3 py-2 text-xs">
          <span className="font-semibold text-accent">Cancel order {order.code}?</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runAction(async () => {
                  const ok = await onUpdateStatus(order.id, 'cancelled');
                  if (ok !== false) {
                    setConfirmCancel(false);
                  }
                })
              }
              className="rounded-full bg-accent px-3 py-1 font-semibold text-cream"
            >
              Yes, cancel
            </button>
            <button
              type="button"
              onClick={() => setConfirmCancel(false)}
              className="rounded-full border border-ink/20 bg-cream px-3 py-1 font-semibold text-ink"
            >
              Keep
            </button>
          </div>
        </div>
      )}
    </>
  );
}
