'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer } from 'lucide-react';

/** A printable card: shop name, QR code and link. Only this card shows on paper (print styles). */
export function QrCard({ shopName, link }: { shopName: string; link: string }) {
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(link, { width: 320, margin: 2 })
      .then((url) => active && setQr(url))
      .catch(() => active && setQr(null));
    return () => {
      active = false;
    };
  }, [link]);

  return (
    <section className="space-y-3">
      <div
        data-print-card
        className="mx-auto max-w-xs rounded-[var(--radius-card)] border border-ink/20 bg-cream p-5 text-center print:max-w-none print:border-0"
      >
        <p className="font-display text-xl font-bold text-ink">{shopName}</p>
        <p className="mt-1 text-sm text-ink/75">Scan to see the menu and order</p>
        {/* A generated data-URL QR code: next/image adds nothing here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && <img src={qr} alt={`QR code for ${link}`} className="mx-auto mt-3 h-48 w-48" />}
        <p className="mt-3 break-all text-sm font-semibold text-ink">{link}</p>
      </div>
      <div className="text-center print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-cream"
        >
          <Printer className="h-3.5 w-3.5" /> Print QR card
        </button>
      </div>
    </section>
  );
}
