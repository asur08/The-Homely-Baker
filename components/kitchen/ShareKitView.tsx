'use client';

import { useMemo } from 'react';
import { Copy, Lock } from 'lucide-react';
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

/**
 * The kitchen "Share" tab: the shop link, an Instagram bio line, WhatsApp replies and a QR card.
 * Until the shop is live (FSSAI number checked) there is no link to share, so it says what to do.
 */
export function ShareKitView({
  shop,
  live = true,
  onOpenFssai,
}: {
  shop: ShopConfig;
  live?: boolean;
  onOpenFssai?: () => void;
}) {
  const link = useMemo(() => shopLink(shop.slug), [shop.slug]);
  const replies = quickReplies(shop, link);

  if (!live) {
    return (
      <div data-testid="share-locked" className="max-w-xl space-y-3 rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-5">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <Lock className="h-4 w-4" aria-hidden="true" /> Your shop link unlocks when you go live
        </p>
        <p className="text-sm text-ink/80">
          Once your FSSAI number is checked, your link, QR card and ready-made WhatsApp messages appear here, and
          customers can order.
        </p>
        {onOpenFssai && (
          <button type="button" className="k-btn k-honey min-h-11 px-4 text-sm" onClick={onOpenFssai}>
            Go to FSSAI number
          </button>
        )}
      </div>
    );
  }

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
