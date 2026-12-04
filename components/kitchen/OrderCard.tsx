'use client';

import { useMemo } from 'react';
import { formatInr } from '@/lib/format';
import { describeTrayLine } from '@/lib/tray-format';
import type { Order, OrderStatus, PaymentStatus, Product, ShopConfig } from '@/lib/types';
import { OrderCardActions } from '@/components/kitchen/OrderCardActions';

interface OrderCardProps {
  shop: ShopConfig;
  products: Product[];
  order: Order;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<boolean | void>;
  onUpdatePayment: (orderId: string, paymentStatus: PaymentStatus, paidPaise: number) => Promise<void>;
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  new: 'New',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready',
  handed: 'Handed',
  cancelled: 'Cancelled',
};

/**
 * Mobile-first kitchen order card displaying details, totals, and action controls.
 */
export function OrderCard({
  shop,
  products,
  order,
  onUpdateStatus,
  onUpdatePayment,
}: OrderCardProps) {
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const boxMap = useMemo(() => new Map(shop.boxes.map((b) => [b.id, b])), [shop.boxes]);

  const slotLabel =
    order.slotId === null
      ? 'Slot TBD'
      : (shop.slots.find((s) => s.id === order.slotId)?.label ?? order.slotId);
  const zoneLabel = order.zone
    ? (shop.deliveryZones.find((z) => z.id === order.zone)?.label ?? order.zone)
    : undefined;

  return (
    <article className="space-y-3 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-lg font-bold text-ink">{order.code}</span>
            {order.source === 'enquiry' && (
              <span className="rounded-full bg-butter px-2 py-0.5 text-[10px] font-semibold text-ink">
                Custom
              </span>
            )}
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                order.status === 'cancelled'
                  ? 'bg-accent/15 text-accent'
                  : order.status === 'new'
                    ? 'bg-butter text-ink'
                    : 'bg-success/15 text-success'
              }`}
            >
              {STATUS_LABEL[order.status]}
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-ink">
            {order.customerName} · {order.whatsapp}
          </p>
          <p className="text-xs text-ink/70">
            {order.fulfilDate} · {slotLabel}
          </p>
        </div>

        <div className="text-right">
          <p className="font-display text-lg font-bold text-ink">{formatInr(order.totalPaise)}</p>
          <p className="text-[11px] font-medium text-ink/70">
            {order.paymentStatus === 'paid'
              ? 'Paid'
              : order.paymentStatus === 'deposit_paid'
                ? `Deposit ${formatInr(order.paidPaise)}`
                : order.depositPaise > 0
                  ? `Unpaid (dep ${formatInr(order.depositPaise)})`
                  : 'Unpaid'}
          </p>
        </div>
      </div>

      <p className="rounded-[var(--radius-tile)] bg-butter/40 px-3 py-1.5 text-xs text-ink/85">
        {order.method === 'delivery'
          ? `Delivery${zoneLabel ? ` · ${zoneLabel}` : ''}${order.address ? ` — ${order.address}` : ''}`
          : `Pickup · ${shop.area}`}
      </p>

      <div className="space-y-1 text-xs text-ink/85">
        {order.lines.length > 0 ? (
          order.lines.map((line, idx) => {
            const item = describeTrayLine(line, productMap, boxMap);
            return (
              <p key={idx}>
                <span className="font-semibold text-ink">{item.title}</span>
                {item.qtyLabel ? ` (${item.qtyLabel})` : ''}
                {item.subtitle ? ` — ${item.subtitle}` : ''}
              </p>
            );
          })
        ) : (
          <p className="font-medium text-ink">
            Custom cake order{order.note ? ` — ${order.note}` : ''}
          </p>
        )}
        {order.lines.length > 0 && order.note && (
          <p className="text-ink/70">Note: {order.note}</p>
        )}
      </div>

      <OrderCardActions
        shopSlug={shop.slug}
        order={order}
        onUpdateStatus={onUpdateStatus}
        onUpdatePayment={onUpdatePayment}
      />
    </article>
  );
}
