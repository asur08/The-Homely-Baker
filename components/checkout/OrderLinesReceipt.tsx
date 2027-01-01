'use client';

import { useMemo } from 'react';
import { formatInr } from '@/lib/format';
import { describeTrayLine } from '@/lib/tray-format';
import type { Product, ShopConfig, TrayLine } from '@/lib/types';

interface OrderLinesReceiptProps {
  shop: ShopConfig;
  products: Product[];
  lines: TrayLine[];
  subtotalPaise: number;
  deliveryPaise: number;
  totalPaise: number;
  deliveryLabel?: string;
  /** The baker still has to set the delivery fee. */
  deliveryPending?: boolean;
  depositPaise?: number;
  paidPaise?: number;
  emptyNote?: string;
}

/**
 * Shared itemized receipt and totals breakdown used in review, success, and order status views.
 */
export function OrderLinesReceipt({
  shop,
  products,
  lines,
  subtotalPaise,
  deliveryPaise,
  totalPaise,
  deliveryLabel,
  deliveryPending = false,
  depositPaise = 0,
  paidPaise = 0,
  emptyNote,
}: OrderLinesReceiptProps) {
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const boxMap = useMemo(() => new Map(shop.boxes.map((b) => [b.id, b])), [shop.boxes]);

  return (
    <div className="space-y-2 text-xs">
      {lines.length > 0 ? (
        <ul className="divide-y divide-ink/10">
          {lines.map((line, idx) => {
            const item = describeTrayLine(line, productMap, boxMap);
            return (
              <li key={idx} className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
                <div>
                  <p className="font-semibold text-ink">{item.title}</p>
                  {item.subtitle && <p className="text-ink/70">{item.subtitle}</p>}
                  {item.qtyLabel && <p className="text-ink/75">{item.qtyLabel}</p>}
                </div>
                <span className="shrink-0 font-bold text-ink">{formatInr(item.pricePaise)}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        emptyNote && <p className="text-ink/80">{emptyNote}</p>
      )}

      <div className="space-y-1 border-t border-ink/10 pt-2.5">
        <div className="flex justify-between text-ink/80">
          <span>Subtotal</span>
          <span>{formatInr(subtotalPaise)}</span>
        </div>
        {(deliveryPaise > 0 || deliveryPending) && (
          <div className="flex justify-between gap-3 text-ink/80">
            <span>{deliveryLabel ? `Delivery (${deliveryLabel})` : 'Delivery'}</span>
            <span>{deliveryPending ? 'Baker will confirm' : formatInr(deliveryPaise)}</span>
          </div>
        )}
        <div className="flex justify-between pt-0.5 text-sm font-bold text-ink">
          <span>{deliveryPending ? 'Total before delivery' : 'Total'}</span>
          <span>{formatInr(totalPaise)}</span>
        </div>
        {depositPaise > 0 && (
          <div className="flex justify-between text-ink/75">
            <span>Required deposit</span>
            <span>{formatInr(depositPaise)}</span>
          </div>
        )}
        {paidPaise > 0 && (
          <div className="flex justify-between font-semibold text-success">
            <span>Paid so far</span>
            <span>{formatInr(paidPaise)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
