'use client';

import { useMemo } from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppBackupOrderUrl, type BackupOrderDraft } from '@/lib/whatsapp';
import type { Product, ShopConfig } from '@/lib/types';

interface WhatsAppBackupProps {
  shop: ShopConfig;
  products: Product[];
  draft: BackupOrderDraft;
}

/** Shown when our order system can't save the order: the customer sends it to the shop on WhatsApp instead. */
export function WhatsAppBackup({ shop, products, draft }: WhatsAppBackupProps) {
  const url = useMemo(() => buildWhatsAppBackupOrderUrl(shop, draft, products), [shop, draft, products]);
  return (
    <div role="alert" className="mt-4 space-y-2.5 rounded-[var(--radius-tile)] border border-ink/15 bg-butter/60 p-3.5">
      <p className="text-sm font-semibold text-ink">Our order system is having a hiccup.</p>
      <p className="text-xs text-ink/80">
        Your order is not lost. Send it straight to {shop.name} on WhatsApp and they will confirm it with you.
      </p>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-success px-5 py-3 text-sm font-semibold text-cream transition-opacity hover:opacity-95"
      >
        <MessageCircle className="h-4 w-4" />
        Send order on WhatsApp
      </a>
    </div>
  );
}
