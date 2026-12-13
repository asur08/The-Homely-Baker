'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Smartphone } from 'lucide-react';
import { formatInr } from '@/lib/format';
import { buildUpiLink } from '@/lib/upi';
import type { Order, ShopConfig } from '@/lib/types';

interface OrderUpiPanelProps {
  shop: ShopConfig;
  order: Order;
}

/**
 * Renders the UPI deep link and desktop scannable QR code for confirmed orders awaiting payment.
 */
export function OrderUpiPanel({ shop, order }: OrderUpiPanelProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const upi = buildUpiLink(shop, order);

  useEffect(() => {
    if (upi.amountRupees <= 0) {
      setQrDataUrl(null);
      return;
    }
    let active = true;
    QRCode.toDataURL(upi.url, { width: 220, margin: 2 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [upi.url, upi.amountRupees]);

  if (upi.amountRupees <= 0) return null;

  return (
    <div className="space-y-4 rounded-[var(--radius-card)] border border-ink/15 bg-primary/35 p-5 sm:p-6">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2 text-center sm:text-left">
          <p className="text-xs font-semibold text-success-ink">
            Confirmed — ready for your UPI advance
          </p>
          <p className="font-display text-2xl font-bold text-ink">
            {formatInr(Math.round(upi.amountRupees * 100))}
          </p>
          <p className="text-xs text-ink/75">
            UPI ID: <span className="font-mono font-semibold text-ink">{shop.upiId}</span>
          </p>
          <a
            href={upi.url}
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream transition-transform duration-150 hover:-translate-y-0.5"
          >
            <Smartphone className="h-4 w-4" />
            {upi.label}
          </a>
        </div>

        {qrDataUrl && (
          <div className="shrink-0 rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-2.5 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`UPI QR code for ${order.code}`}
              width={160}
              height={160}
              className="h-40 w-40"
            />
            <p className="mt-1 text-[11px] font-medium text-ink/70">Scan with any UPI app</p>
          </div>
        )}
      </div>
    </div>
  );
}
