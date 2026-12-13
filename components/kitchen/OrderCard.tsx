'use client';

import { useMemo } from 'react';
import { formatDayDate, formatInr } from '@/lib/format';
import { describeTrayLine, linePhotoUrls } from '@/lib/tray-format';
import type { Order, OrderStatus, PaymentStatus, Product, ShopConfig } from '@/lib/types';
import { ProductVisual } from '@/components/ui/ProductVisual';
import { OrderCardActions } from '@/components/kitchen/OrderCardActions';
import { ReferencePhotos } from '@/components/kitchen/ReferencePhotos';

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
 * Mobile-first culinary ledger order card displaying customer details, IST slot, tabular totals, and actions.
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

  const thumbs = useMemo(() => {
    const list: Product[] = [];
    for (const line of order.lines) {
      if (line.type === 'box') {
        for (const item of line.items) {
          const prod = productMap.get(item.productId);
          if (prod) {
            for (let i = 0; i < Math.min(item.qty, 4); i += 1) list.push(prod);
          }
        }
      } else {
        const prod = productMap.get(line.productId);
        if (prod) list.push(prod);
      }
    }
    return list.slice(0, 8);
  }, [order.lines, productMap]);

  return (
    <article
      data-kitchen-order={order.id}
      className="space-y-3.5 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-base font-bold tracking-tight text-ink">{order.code}</span>
            {order.source === 'enquiry' && (
              <span className="rounded-[var(--radius-tile)] border border-ink/15 bg-butter px-2 py-0.5 text-xs font-semibold text-ink">
                Custom
              </span>
            )}
            <span
              className={`rounded-[var(--radius-tile)] px-2.5 py-0.5 text-xs font-semibold ${
                order.status === 'cancelled'
                  ? 'bg-accent/15 text-accent-ink'
                  : order.status === 'new'
                    ? 'border border-ink/15 bg-butter text-ink'
                    : 'bg-success/15 text-success-ink'
              }`}
            >
              {STATUS_LABEL[order.status]}
            </span>
          </div>
          <p className="mt-1.5 font-heading text-lg font-semibold text-ink">{order.customerName}</p>
          <p className="text-sm text-ink/80 tabular-nums">{order.whatsapp}</p>
          <p className="mt-0.5 text-sm text-ink/70 tabular-nums">
            {formatDayDate(order.fulfilDate)} · {slotLabel}
          </p>
        </div>

        <div className="text-right">
          <p className="font-display text-xl font-bold tabular-nums text-ink">{formatInr(order.totalPaise)}</p>
          <p className="mt-0.5 text-sm font-medium tabular-nums text-ink/70">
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

      <p className="rounded-[var(--radius-tile)] border border-ink/10 bg-butter/40 px-3 py-2 text-sm text-ink/85">
        {order.method === 'delivery'
          ? `Delivery${zoneLabel ? ` · ${zoneLabel}` : ''}${order.address ? ` — ${order.address}` : ''}`
          : `Pickup · ${shop.area}`}
      </p>

      {thumbs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-hidden="true">
          {thumbs.map((prod, idx) => (
            <div
              key={`${prod.id}-${idx}`}
              style={{ backgroundColor: prod.bg }}
              className="h-9 w-9 overflow-hidden rounded-[var(--radius-tile)] border border-ink/12 p-0.5"
            >
              <ProductVisual
                name={prod.name}
                shape={prod.shape}
                bg="transparent"
                image={prod.image}
                withShadow={false}
                className="h-full w-full p-0"
              />
            </div>
          ))}
        </div>
      )}

      <div className="space-y-1 text-sm text-ink/85">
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
        {order.reminder && (
          <p data-testid="order-reminder" className="text-ink/75">
            Remind next year: {order.reminder.personName}&rsquo;s {order.reminder.kind} (
            {new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
              new Date(`${order.reminder.date}T00:00:00Z`),
            )}
            )
          </p>
        )}
        <ReferencePhotos
          urls={order.lines.flatMap((line) => linePhotoUrls(line, productMap))}
          label="Order reference photo"
        />
      </div>

      <OrderCardActions
        shop={shop}
        order={order}
        onUpdateStatus={onUpdateStatus}
        onUpdatePayment={onUpdatePayment}
      />
    </article>
  );
}
