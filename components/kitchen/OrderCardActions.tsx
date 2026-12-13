'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ExternalLink, MessageCircle } from 'lucide-react';
import { pushToast } from '@/components/ui/ToastStack';
import { browserOrigin, orderStatusPath } from '@/lib/order-links';
import { buildWhatsAppCustomerOrderUrl } from '@/lib/whatsapp';
import type { Order, OrderStatus, PaymentStatus, ShopConfig } from '@/lib/types';

interface OrderCardActionsProps {
  shop: ShopConfig;
  order: Order;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<boolean | void>;
  onUpdatePayment: (orderId: string, paymentStatus: PaymentStatus, paidPaise: number) => Promise<void>;
}

type NextStep = { next: OrderStatus; label: string };

/** The one main button for each order: the next step in the kitchen. */
export function nextStepFor(order: Pick<Order, 'status' | 'method'>): NextStep | null {
  switch (order.status) {
    case 'new':
      return { next: 'confirmed', label: 'Confirm order' };
    case 'confirmed':
      return { next: 'preparing', label: 'Start preparing' };
    case 'preparing':
      return { next: 'ready', label: 'Mark ready' };
    case 'ready':
      return { next: 'handed', label: order.method === 'delivery' ? 'Mark delivered' : 'Mark picked up' };
    default:
      return null;
  }
}

const QUIET =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ink/20 px-4 text-sm font-semibold text-ink hover:bg-butter disabled:opacity-50';

/**
 * One main button for the next step, WhatsApp one tap away, and the rest (payments, order page,
 * cancel) under "More". Cancel still asks first.
 */
export function OrderCardActions({
  shop,
  order,
  onUpdateStatus,
  onUpdatePayment,
}: OrderCardActionsProps) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);

  const nextStep = nextStepFor(order);
  const canCancel = order.status !== 'cancelled' && order.status !== 'handed';
  const open = order.status !== 'cancelled';
  const canMarkDeposit = open && order.paymentStatus === 'unpaid' && order.depositPaise > 0;
  const canMarkPaid = open && order.paymentStatus !== 'paid';
  // A handed-over order that is still unpaid: "Mark Paid" becomes the main button.
  const paidIsMain = !nextStep && canMarkPaid;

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
  const markPaid = () =>
    void runAction(async () => {
      await onUpdatePayment(order.id, 'paid', order.totalPaise);
      pushToast('Paid in full — recorded', 'success');
    });

  return (
    <>
      <div className="space-y-2 border-t border-ink/10 pt-3">
        <div className="flex items-center gap-2">
          {(nextStep || paidIsMain) && (
            <button
              type="button"
              disabled={busy}
              data-main-action
              onClick={
                nextStep
                  ? () =>
                      void runAction(async () => {
                        const ok = await onUpdateStatus(order.id, nextStep.next);
                        if (ok !== false) {
                          const winNote: Record<OrderStatus, string> = {
                            new: 'Updated',
                            confirmed: 'Order confirmed — advance link is ready',
                            preparing: 'Baking started',
                            ready: 'Ready for hand-over',
                            handed: 'Order completed — nice work',
                            cancelled: 'Order cancelled',
                          };
                          pushToast(winNote[nextStep.next], 'success');
                        }
                      })
                  : markPaid
              }
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-ink px-5 text-base font-semibold text-cream disabled:opacity-50"
            >
              {nextStep ? nextStep.label : 'Mark Paid'}
            </button>
          )}
          <a
            href={buildWhatsAppCustomerOrderUrl(shop, order, browserOrigin())}
            target="_blank"
            rel="noopener noreferrer"
            className={QUIET}
          >
            <MessageCircle className="h-4 w-4 text-success" aria-hidden="true" />
            WhatsApp
          </a>
        </div>

        <details className="group">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-full px-2 text-sm font-semibold text-ink/80 hover:text-ink [&::-webkit-details-marker]:hidden">
            More
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {canMarkDeposit && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAction(async () => {
                    await onUpdatePayment(order.id, 'deposit_paid', order.depositPaise);
                    pushToast('Advance recorded', 'success');
                  })
                }
                className={QUIET}
              >
                Mark Deposit Paid
              </button>
            )}
            {canMarkPaid && !paidIsMain && (
              <button type="button" disabled={busy} onClick={markPaid} className={QUIET}>
                Mark Paid
              </button>
            )}
            <Link href={orderStatusPath(shop.slug, order)} className={QUIET}>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Order page
            </Link>
            {canCancel && !confirmCancel && (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-accent-ink hover:bg-accent/10"
              >
                Cancel
              </button>
            )}
          </div>
        </details>
      </div>

      {confirmCancel && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-tile)] border border-accent/30 bg-accent/10 px-3 py-2 text-sm">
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
              className="inline-flex min-h-11 items-center rounded-full bg-accent px-4 font-semibold text-cream"
            >
              Yes, cancel
            </button>
            <button
              type="button"
              onClick={() => setConfirmCancel(false)}
              className="inline-flex min-h-11 items-center rounded-full border border-ink/20 bg-cream px-4 font-semibold text-ink"
            >
              Keep
            </button>
          </div>
        </div>
      )}
    </>
  );
}
