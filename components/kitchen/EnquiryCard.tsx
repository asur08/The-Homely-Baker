'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, MessageCircle } from 'lucide-react';
import { formatInr } from '@/lib/format';
import { buildWhatsAppQuoteUrl } from '@/lib/whatsapp';
import type { ConvertEnquiryOverrides, SaveQuoteInput } from '@/lib/repo/types';
import type { Enquiry, Order, ShopConfig } from '@/lib/types';
import { QuoteForm } from '@/components/kitchen/QuoteForm';

interface EnquiryCardProps {
  shop: ShopConfig;
  enquiry: Enquiry;
  linkedOrder?: Order;
  onSaveQuote: (enquiryId: string, quote: SaveQuoteInput) => Promise<Enquiry>;
  onConvert: (enquiryId: string, overrides?: ConvertEnquiryOverrides) => Promise<Order>;
}

const STATUS_BADGE: Record<Enquiry['status'], string> = {
  new: 'New enquiry',
  quoted: 'Quoted',
  won: 'Converted',
  lost: 'Closed',
};

/**
 * Kitchen enquiry card displaying details, photo thumbnails, QuoteForm, and 1-tap Convert to Order.
 */
export function EnquiryCard({
  shop,
  enquiry,
  linkedOrder,
  onSaveQuote,
  onConvert,
}: EnquiryCardProps) {
  const [showOverrides, setShowOverrides] = useState(false);
  const [slotId, setSlotId] = useState('');
  const [address, setAddress] = useState(enquiry.address ?? '');
  const [converting, setConverting] = useState(false);

  const handleConvert = async () => {
    if (converting) return;
    setConverting(true);
    try {
      const overrides: ConvertEnquiryOverrides = {};
      if (slotId) overrides.slotId = slotId;
      if (address.trim() && address.trim() !== (enquiry.address ?? '')) {
        overrides.address = address.trim();
      }
      await onConvert(enquiry.id, Object.keys(overrides).length > 0 ? overrides : undefined);
    } finally {
      setConverting(false);
    }
  };

  return (
    <article className="space-y-3 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-base font-bold text-ink">{enquiry.occasion}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                enquiry.status === 'won'
                  ? 'bg-success/15 text-success'
                  : enquiry.status === 'quoted'
                    ? 'bg-primary text-ink'
                    : 'bg-butter text-ink'
              }`}
            >
              {STATUS_BADGE[enquiry.status]}
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-ink">
            {enquiry.customerName} · {enquiry.whatsapp}
          </p>
          <p className="text-xs text-ink/70">
            Needed {enquiry.neededDate} · {enquiry.weightKg} kg ·{' '}
            {enquiry.eggless ? 'Eggless' : 'Regular'}
          </p>
        </div>

        {enquiry.quotePaise !== undefined && (
          <div className="text-right">
            <p className="font-display text-lg font-bold text-ink">
              {formatInr(enquiry.quotePaise)}
            </p>
            {enquiry.depositPaise ? (
              <p className="text-[11px] text-ink/70">
                Deposit {formatInr(enquiry.depositPaise)}
              </p>
            ) : null}
          </div>
        )}
      </div>

      <div className="space-y-1 text-xs text-ink/85">
        <p>
          <span className="font-semibold text-ink">Flavour:</span> {enquiry.flavour}
        </p>
        {enquiry.company && (
          <p>
            <span className="font-semibold text-ink">Company:</span> {enquiry.company}
            {enquiry.quantity ? ` (${enquiry.quantity} qty)` : ''}
          </p>
        )}
        {enquiry.notes && <p className="text-ink/80">{enquiry.notes}</p>}
      </div>

      {enquiry.photoUrls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {enquiry.photoUrls.map((url, idx) => (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              key={`${idx}-${url.slice(0, 20)}`}
              src={url}
              alt={`Enquiry reference ${idx + 1}`}
              className="h-14 w-14 rounded-[var(--radius-tile)] border border-ink/15 object-cover"
            />
          ))}
        </div>
      )}

      {enquiry.status !== 'won' && enquiry.status !== 'lost' && (
        <QuoteForm shop={shop} enquiry={enquiry} onSaveQuote={onSaveQuote} />
      )}

      {enquiry.status === 'quoted' && (
        <div className="space-y-2 border-t border-ink/10 pt-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={converting}
              onClick={() => void handleConvert()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream disabled:opacity-60"
            >
              <span>{converting ? 'Converting…' : 'Convert to Order'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <a
              href={buildWhatsAppQuoteUrl(shop, enquiry)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-ink/20 px-3 py-2 text-xs font-medium text-ink hover:bg-butter"
            >
              <MessageCircle className="h-3.5 w-3.5 text-success" />
              WhatsApp
            </a>
          </div>

          <button
            type="button"
            onClick={() => setShowOverrides((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-ink/70 hover:text-ink"
          >
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showOverrides ? 'rotate-180' : ''}`} />
            Optional slot / address override
          </button>

          {showOverrides && (
            <div className="grid gap-2 rounded-[var(--radius-tile)] border border-ink/10 bg-butter/30 p-2.5 sm:grid-cols-2">
              <select
                aria-label="Override slot"
                value={slotId}
                onChange={(e) => setSlotId(e.target.value)}
                className="rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-2.5 py-1.5 text-xs text-ink"
              >
                <option value="">Slot TBD</option>
                {shop.slots.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {slot.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                aria-label="Override address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Address (optional)"
                className="rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-2.5 py-1.5 text-xs text-ink"
              />
            </div>
          )}
        </div>
      )}

      {enquiry.status === 'won' && linkedOrder && (
        <div className="flex items-center justify-between rounded-[var(--radius-tile)] bg-success/10 px-3 py-2 text-xs font-semibold text-success">
          <span>Order {linkedOrder.code} created</span>
          <Link href={`/s/${shop.slug}/order/${linkedOrder.code}`} className="underline">
            View order
          </Link>
        </div>
      )}
    </article>
  );
}
