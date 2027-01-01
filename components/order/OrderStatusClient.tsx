'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, MessageCircle } from 'lucide-react';
import { formatKm } from '@/lib/delivery';
import { formatDayDate, formatInr } from '@/lib/format';
import { browserOrigin } from '@/lib/order-links';
import { getOrderRepository, isPracticeMode } from '@/lib/repo';
import { buildWhatsAppOrderUrl } from '@/lib/whatsapp';
import type { Order, OrderFeedback, OrderStatus, PaymentStatus, Product, ShopConfig } from '@/lib/types';
import { OrderLinesReceipt } from '@/components/checkout/OrderLinesReceipt';
import { OrderFeedbackCard } from '@/components/order/OrderFeedbackCard';
import { OrderUpiPanel } from '@/components/order/OrderUpiPanel';
import { PaymentReportCard, PaymentReportWaiting } from '@/components/order/PaymentReportCard';

interface OrderStatusClientProps {
  shop: ShopConfig;
  products: Product[];
  code: string;
  /** Customer secret from `?k=`. Omit only for staff views. */
  accessToken?: string;
}

/** How often an open, visible order page re-reads its order. */
export const ORDER_REFRESH_MS = 30_000;

/** Orders that will not change any more: the page stops refreshing. */
const FINAL_STATUSES = new Set<OrderStatus>(['handed', 'cancelled']);

const PROGRESS_STEPS: { id: OrderStatus; label: string }[] = [
  { id: 'new', label: 'Placed' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'preparing', label: 'Baking' },
  { id: 'ready', label: 'Ready' },
  { id: 'handed', label: 'Handed over' },
];

const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid',
  deposit_paid: 'Deposit paid',
  paid: 'Paid in full',
};

const UPI_ELIGIBLE_STATUSES = new Set<OrderStatus>(['confirmed', 'preparing', 'ready']);

/**
 * Live order tracking & UPI QR/deep-link payment view backed by OrderRepository subscriptions.
 */
export function OrderStatusClient({ shop, products, code, accessToken }: OrderStatusClientProps) {
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [existingFeedback, setExistingFeedback] = useState<OrderFeedback | null>(null);
  const feedbackLoadedRef = useRef(false);
  const syncRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    let active = true;
    feedbackLoadedRef.current = false;
    const repo = getOrderRepository();
    const sync = () => {
      const orderPromise = repo.getOrderByCode(shop.slug, code, accessToken);
      const feedbackPromise = feedbackLoadedRef.current
        ? Promise.resolve(undefined)
        : repo.getFeedbackForOrder(shop.slug, code, accessToken);
      Promise.all([orderPromise, feedbackPromise])
        .then(([found, fb]) => {
          if (!active) return;
          setOrder(found);
          if (fb !== undefined) {
            setExistingFeedback(fb);
            if (fb !== null) feedbackLoadedRef.current = true;
          }
        })
        // A failed re-check (weak signal) keeps the order already on screen; only a first load
        // that fails shows "not found".
        .catch(() => {
          if (active) setOrder((current) => (current === undefined ? null : current));
        });
    };
    syncRef.current = sync;
    sync();
    const unsubscribe = repo.subscribe(shop.slug, sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [shop.slug, code, accessToken]);

  // Customers get no realtime pushes, so re-read while the page is visible, until the order is done.
  const finished = order ? FINAL_STATUSES.has(order.status) : false;
  useEffect(() => {
    if (finished) return;
    const refresh = () => {
      if (document.visibilityState === 'visible') syncRef.current();
    };
    const timer = setInterval(refresh, ORDER_REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [finished]);

  if (order === undefined) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm text-ink/70">
        Loading order {code}…
      </div>
    );
  }

  if (order === null) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-[var(--radius-card)] border border-ink/15 bg-cream p-6 shadow-[var(--shadow-warm)]">
          <h1 className="font-display text-2xl font-semibold text-ink">Order {code} not found</h1>
          <p className="mt-2 text-sm text-ink/75">
            We couldn&apos;t find this order. Open the link from your order message, or ask the baker on
            WhatsApp.
          </p>
          {isPracticeMode() && (
            <p className="mt-1 text-xs text-ink/75">
              In demo mode, orders are stored in your current browser on this device.
            </p>
          )}
          <Link
            href={`/s/${shop.slug}/menu`}
            className="mt-5 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream"
          >
            Back to menu
          </Link>
        </div>
      </div>
    );
  }

  const stepIndex = PROGRESS_STEPS.findIndex((s) => s.id === order.status);
  const slotLabel =
    order.slotId === null
      ? 'To be confirmed'
      : (shop.slots.find((s) => s.id === order.slotId)?.label ?? order.slotId);
  const zoneLabel =
    order.distanceKm !== undefined
      ? formatKm(order.distanceKm)
      : order.zone
        ? (shop.deliveryZones.find((z) => z.id === order.zone)?.label ?? order.zone)
        : undefined;
  const showUpi = UPI_ELIGIBLE_STATUSES.has(order.status) && order.paymentStatus !== 'paid';
  const paymentReported = order.paymentReport?.state === 'waiting';

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <div className="rounded-[var(--radius-card)] border border-ink/15 bg-cream p-5 shadow-[var(--shadow-warm)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink/75">Order code</p>
            <h1 className="font-display text-3xl font-bold tracking-wide text-ink">{order.code}</h1>
            <p className="mt-1 text-xs text-ink/75">
              {formatDayDate(order.fulfilDate)} · {slotLabel}
            </p>
          </div>
          <span className="rounded-full border border-ink/15 bg-butter px-3 py-1 text-xs font-semibold text-ink">
            {PAYMENT_LABELS[order.paymentStatus]}
          </span>
        </div>

        {order.status === 'cancelled' ? (
          <div className="mt-4 rounded-[var(--radius-tile)] border border-accent/35 bg-accent/10 px-4 py-3 text-xs font-semibold text-accent-ink">
            This order was cancelled. Message {shop.name} on WhatsApp for help.
          </div>
        ) : (
          <ol className="mt-5 grid grid-cols-5 gap-1.5">
            {PROGRESS_STEPS.map((step, idx) => {
              const reached = stepIndex >= idx;
              return (
                <li key={step.id} className="space-y-1 text-center">
                  <div className={`h-1.5 rounded-full ${reached ? 'bg-success' : 'bg-ink/15'}`} />
                  <span className={`block text-[11px] font-medium ${reached ? 'text-ink' : 'text-ink/45'}`}>
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {order.status === 'new' && (
        <div className="space-y-3 rounded-[var(--radius-card)] border border-ink/15 bg-butter/50 p-5">
          <div className="flex items-start gap-2.5 text-xs text-ink/85">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div>
              <p className="font-semibold text-ink">Awaiting kitchen confirmation</p>
              <p className="mt-1">
                {order.deliveryFeePending
                  ? `${shop.name} will add the delivery fee and confirm your slot. UPI payment unlocks then, for the full amount.`
                  : "UPI payment unlocks as soon as our kitchen confirms your slot. Send your summary on WhatsApp if you haven't yet."}
              </p>
            </div>
          </div>
          <a
            href={buildWhatsAppOrderUrl(shop, order, products, browserOrigin())}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-success px-5 py-3 text-sm font-semibold text-cream"
          >
            <MessageCircle className="h-4 w-4" />
            Confirm on WhatsApp
          </a>
        </div>
      )}

      {/* While the baker checks a reported payment, the pay button hides so nobody pays twice. */}
      {showUpi && !paymentReported && <OrderUpiPanel shop={shop} order={order} />}
      {showUpi &&
        (accessToken ? (
          <PaymentReportCard shop={shop} order={order} accessToken={accessToken} onReported={setOrder} />
        ) : (
          <PaymentReportWaiting order={order} />
        ))}

      {order.paymentStatus === 'paid' && (
        <div className="flex items-center gap-2 rounded-[var(--radius-card)] border border-success/30 bg-primary/40 px-5 py-4 text-sm font-semibold text-success">
          <CheckCircle2 className="h-5 w-5" />
          Paid in full ({formatInr(order.paidPaise)})
        </div>
      )}

      <div className="space-y-3 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-5 text-xs">
        <h2 className="font-heading text-sm font-semibold text-ink">Order summary</h2>
        <p className="text-ink/80">
          {order.method === 'delivery'
            ? `Delivery (${zoneLabel ?? 'Local'}) — ${order.address ?? ''}${order.pincode ? `, ${order.pincode}` : ''}${
                order.landmark ? ` (Landmark: ${order.landmark})` : ''
              }`
            : `Pickup at ${shop.area}`}
        </p>
        <div className="border-t border-ink/10 pt-2">
          <OrderLinesReceipt
            shop={shop}
            products={products}
            lines={order.lines}
            subtotalPaise={order.subtotalPaise}
            deliveryPaise={order.deliveryPaise}
            totalPaise={order.totalPaise}
            deliveryLabel={zoneLabel}
            deliveryPending={order.deliveryFeePending}
            depositPaise={order.depositPaise}
            paidPaise={order.paidPaise}
            emptyNote={`Custom celebration order${order.note ? ` — ${order.note}` : ''}`}
          />
        </div>
      </div>

      {order.policyText && (
        <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream px-4 py-3 text-xs text-ink">
          <p className="font-semibold">Cancellation policy you agreed to</p>
          <p className="mt-1 whitespace-pre-line text-ink/80">{order.policyText}</p>
        </div>
      )}

      <OrderFeedbackCard
        shop={shop}
        order={order}
        existingFeedback={existingFeedback}
        accessToken={accessToken}
      />

      <div className="text-center">
        <Link
          href={`/s/${shop.slug}/menu`}
          className="text-xs font-semibold text-ink/75 underline-offset-2 hover:text-ink hover:underline"
        >
          Back to menu
        </Link>
      </div>
    </div>
  );
}
