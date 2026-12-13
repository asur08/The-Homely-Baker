'use client';

import { useMemo } from 'react';
import { Copy } from 'lucide-react';
import { instagramBioText, quickReplies, shopLink } from '@/lib/share-kit';
import type { ShopConfig } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';
import { QrCard } from '@/components/kitchen/QrCard';

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    pushToast('Copied — ready to paste in WhatsApp or Instagram', 'success');
  } catch {
    pushToast('Could not copy. Press and hold the text to copy it.', 'accent');
  }
}

function CopyRow({ title, text, button }: { title: string; text: string; button: string }) {
  return (
    <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <button
          type="button"
          aria-label={button}
          onClick={() => void copy(text)}
          className="inline-flex items-center gap-1 rounded-full border border-ink/20 px-3 py-1 text-sm font-semibold text-ink hover:bg-butter"
        >
          <Copy className="h-3 w-3" /> Copy
        </button>
      </div>
      <p className="mt-1.5 break-all text-sm text-ink/80">{text}</p>
    </div>
  );
}

/** The kitchen "Share" tab: the shop link, an Instagram bio line, WhatsApp replies and a QR card. */
export function ShareKitView({ shop }: { shop: ShopConfig }) {
  const link = useMemo(() => shopLink(shop.slug), [shop.slug]);
  const replies = quickReplies(shop, link);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3 print:hidden">
        <CopyRow title="Your shop link" text={link} button="Copy shop link" />
        <CopyRow title="Instagram bio" text={instagramBioText(link)} button="Copy Instagram bio" />
        <p className="pt-1 text-sm font-semibold uppercase tracking-wide text-ink/75">WhatsApp quick replies</p>
        {replies.map((r) => (
          <CopyRow key={r.label} title={r.label} text={r.text} button={`Copy “${r.label}”`} />
        ))}
      </div>
      <QrCard shopName={shop.name} link={link} />
    </div>
  );
}
