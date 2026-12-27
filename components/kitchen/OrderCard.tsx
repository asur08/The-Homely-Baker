'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CalendarClock, Phone, Store, Truck } from 'lucide-react';
import { formatDayDate, formatInr } from '@/lib/format';
import { describeTrayLine, linePhotoUrls } from '@/lib/tray-format';
import type { Order, OrderStatus, PaymentStatus, Product, ShopConfig } from '@/lib/types';
import { ProductVisual } from '@/components/ui/ProductVisual';
import { OrderCardActions } from '@/components/kitchen/OrderCardActions';
import { PaymentReportCheck } from '@/components/kitchen/PaymentReportCheck';
import { ReferencePhotos } from '@/components/kitchen/ReferencePhotos';
import { OrderSteps } from '@/components/kitchen/OrderSteps';
import { SprinkleBurst } from '@/components/kitchen/KitchenDecor';
import { BlockNumberButton } from '@/components/kitchen/BlockNumberButton';

interface OrderCardProps {
  shop: ShopConfig;
  products: Product[];
  order: Order;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<boolean | void>;
  onUpdatePayment: (orderId: string, paymentStatus: PaymentStatus, paidPaise: number) => Promise<void>;
  /** True for an order that arrived while the kitchen was open: it drops in and rings its bell. */
  fresh?: boolean;
}

/** Status pill colours: a frosting tint with a dark ink of its own hue (all above 6:1). */
const STATUS_TONE: Record<OrderStatus, string> = {
  new: 'bg-[#FDE2E7] text-[#8A2238]',
  confirmed: 'bg-[#FFF1C9] text-[#7A5200]',
  preparing: 'bg-[#FCE3D6] text-[#7A2E1D]',
  ready: 'bg-[#DFF0E7] text-[#1F5A3E]',
  handed: 'bg-[#DFF0E7] text-[#1F5A3E]',
  cancelled: 'bg-ink/10 text-ink/80',
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  new: 'New',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready',
  handed: 'Handed',
  cancelled: 'Cancelled',
};

/** Sprinkles burst out of the card for a moment when the order is handed over. */
function useDoneBurst(status: OrderStatus) {
  const previous = useRef(status);
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    if (status === 'handed' && previous.current !== 'handed') setBurst((n) => n + 1);
    previous.current = status;
  }, [status]);
  useEffect(() => {
    if (!burst) return;
    const done = window.setTimeout(() => setBurst(0), 1300);
    return () => window.clearTimeout(done);
  }, [burst]);
  return burst;
}

/**
 * One order as a warm ticket: who, when and how much on top, the five kitchen steps, what to bake,
 * and the one next-step button. New orders drop in; handed-over orders get a sprinkle burst.
 */
export function OrderCard({
  shop,
  products,
  order,
  onUpdateStatus,
  onUpdatePayment,
  fresh = false,
}: OrderCardProps) {
  const burst = useDoneBurst(order.status);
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
      className={`relative space-y-4 rounded-[var(--radius-card)] bg-cream p-4 sm:p-6 ${fresh ? 'k-arrive' : ''} ${
        order.status === 'cancelled' ? 'opacity-75' : ''
      }`}
    >
      {burst > 0 && <SprinkleBurst key={burst} />}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {fresh && order.status === 'new' && (
              <span className="k-bell grid h-7 w-7 place-items-center rounded-full bg-primary text-ink" aria-hidden="true">
                <Bell className="h-4 w-4" />
              </span>
            )}
            <span className="rounded-full bg-ink/[0.06] px-2.5 py-0.5 font-mono text-sm font-bold tracking-tight text-ink">
              {order.code}
            </span>
            {order.source === 'enquiry' && (
              <span className="rounded-full bg-[#E8EEFA] px-2.5 py-0.5 text-sm font-bold text-[#2B3F6B]">Custom</span>
            )}
            <span className={`rounded-full px-2.5 py-0.5 text-sm font-extrabold ${STATUS_TONE[order.status]}`}>
              {STATUS_LABEL[order.status]}
            </span>
          </div>
          <p className="mt-2 font-heading text-[1.35rem] leading-tight font-bold text-ink">{order.customerName}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-ink/80 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3.5 w-3.5 text-ink/55" aria-hidden="true" />
              {order.whatsapp}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5 text-ink/55" aria-hidden="true" />
              {formatDayDate(order.fulfilDate)} · {slotLabel}
            </span>
          </p>
        </div>

        <div className="flex w-full items-center gap-2.5 sm:block sm:w-auto sm:text-right">
          <p className="font-display text-[1.6rem] leading-none tabular-nums text-ink">{formatInr(order.totalPaise)}</p>
          <p
            className={`inline-block rounded-full sm:mt-1.5 px-2.5 py-0.5 text-sm font-bold tabular-nums ${
              order.paymentStatus === 'paid'
                ? 'bg-[#DFF0E7] text-[#1F5A3E]'
                : order.paymentStatus === 'deposit_paid'
                  ? 'bg-[#FFF1C9] text-[#7A5200]'
                  : 'bg-ink/[0.06] text-ink/80'
            }`}
          >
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

      {order.status !== 'cancelled' && <OrderSteps status={order.status} />}

      <p className="flex items-start gap-2 rounded-[var(--radius-tile)] bg-[#FFF6E6] px-3.5 py-2.5 text-sm text-ink/85">
        {order.method === 'delivery' ? (
          <Truck className="mt-0.5 h-4 w-4 flex-none text-[#7A5200]" aria-hidden="true" />
        ) : (
          <Store className="mt-0.5 h-4 w-4 flex-none text-[#7A5200]" aria-hidden="true" />
        )}
        <span>
          {order.method === 'delivery'
            ? `Delivery${zoneLabel ? ` · ${zoneLabel}` : ''}${order.address ? ` — ${order.address}` : ''}`
            : `Pickup · ${shop.area}`}
        </span>
      </p>

      {thumbs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-hidden="true">
          {thumbs.map((prod, idx) => (
            <div
              key={`${prod.id}-${idx}`}
              style={{ backgroundColor: prod.bg }}
              className="h-11 w-11 overflow-hidden rounded-[14px] p-0.5 shadow-[inset_0_0_0_1.5px_rgba(59,34,24,0.12)]"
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

      <PaymentReportCheck slug={shop.slug} order={order} />
      <OrderCardActions
        shop={shop}
        order={order}
        onUpdateStatus={onUpdateStatus}
        onUpdatePayment={onUpdatePayment}
      />
      <div className="flex justify-end print:hidden">
        <BlockNumberButton phone={order.whatsapp} />
      </div>
    </article>
  );
}
