'use client';

import { formatDayDate } from '@/lib/format';
import { useMemo } from 'react';
import Link from 'next/link';
import { CheckCircle2, MessageCircle, QrCode } from 'lucide-react';
import { browserOrigin, orderStatusPath } from '@/lib/order-links';
import { buildWhatsAppOrderUrl } from '@/lib/whatsapp';
import type { Order, Product, ShopConfig } from '@/lib/types';
import { OrderGiftAnimation } from '@/components/checkout/OrderGiftAnimation';
import { OrderLinesReceipt } from '@/components/checkout/OrderLinesReceipt';

interface SuccessViewProps {
  shop: ShopConfig;
  products: Product[];
  order: Order;
  onClose: () => void;
}

/**
 * Post-checkout receipt view showing the generated order code, WhatsApp confirmation link, and UPI tracking link.
 */
export function SuccessView({ shop, products, order, onClose }: SuccessViewProps) {
  const whatsappUrl = useMemo(
    () => buildWhatsAppOrderUrl(shop, order, products, browserOrigin()),
    [shop, order, products],
  );
  const slotLabel =
    order.slotId === null
      ? 'To be confirmed'
      : (shop.slots.find((s) => s.id === order.slotId)?.label ?? order.slotId);

  return (
    <div className="space-y-4">
      <div className="theme-card flex flex-col items-center rounded-[var(--radius-tile)] bg-primary/40 px-4 py-4 text-center">
        <OrderGiftAnimation shop={shop} products={products} order={order} />
        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-success-ink">
          <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
          <span>Packed &amp; sent to {shop.name}</span>
        </p>
        <p className="mt-1 font-display text-2xl font-bold tracking-wide text-ink">{order.code}</p>
        <p className="mt-1 text-xs text-ink/75">
          {formatDayDate(order.fulfilDate)} · {slotLabel}
        </p>
        <p className="mt-1.5 text-xs text-ink/75">
          Say hi on WhatsApp below — {shop.name} will confirm and share your UPI link.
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

      <div className="space-y-2.5">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-success px-5 py-3 text-sm font-semibold text-cream transition-opacity hover:opacity-95"
        >
          <MessageCircle className="h-4 w-4" />
          Confirm on WhatsApp
        </a>

        <Link
          href={orderStatusPath(shop.slug, order)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-ink/20 bg-butter/60 px-5 py-3 text-sm font-semibold text-ink hover:bg-butter"
        >
          <QrCode className="h-4 w-4 text-accent" />
          Track &amp; Pay via UPI
        </Link>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-full px-5 py-2 text-xs font-semibold text-ink/75 underline-offset-2 hover:text-ink hover:underline"
        >
          Back to menu
        </button>
      </div>
    </div>
  );
}
