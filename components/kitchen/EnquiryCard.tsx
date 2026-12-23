'use client';

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { browserOrigin, orderStatusPath } from '@/lib/order-links';
import { formatDayDate, formatInr } from '@/lib/format';
import { buildWhatsAppQuoteUrl } from '@/lib/whatsapp';
import type { ConvertEnquiryOverrides, SaveQuoteInput } from '@/lib/repo/types';
import type { Enquiry, Order, ShopConfig } from '@/lib/types';
import { EnquiryConvertPanel } from '@/components/kitchen/EnquiryConvertPanel';
import { QuoteForm } from '@/components/kitchen/QuoteForm';
import { ReferencePhotos } from '@/components/kitchen/ReferencePhotos';
import { BlockNumberButton } from '@/components/kitchen/BlockNumberButton';

interface EnquiryCardProps {
  shop: ShopConfig;
  enquiry: Enquiry;
  linkedOrder?: Order;
  onSaveQuote: (enquiryId: string, quote: SaveQuoteInput) => Promise<Enquiry>;
  onConvert: (enquiryId: string, overrides?: ConvertEnquiryOverrides) => Promise<Order | null>;
}

const STATUS_BADGE: Record<Enquiry['status'], string> = {
  new: 'New enquiry',
  quoted: 'Quoted',
  won: 'Converted',
  lost: 'Closed',
};

/**
 * Kitchen enquiry card displaying details, fulfilment method/zone, photos, QuoteForm, and conversion.
 */
export function EnquiryCard({
  shop,
  enquiry,
  linkedOrder,
  onSaveQuote,
  onConvert,
}: EnquiryCardProps) {
  const zoneLabel = enquiry.zone
    ? (shop.deliveryZones.find((z) => z.id === enquiry.zone)?.label ?? enquiry.zone)
    : undefined;

  return (
    <article className="space-y-3 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-base font-bold text-ink">{enquiry.occasion}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                enquiry.status === 'won'
                  ? 'bg-success/15 text-success-ink'
                  : enquiry.status === 'quoted'
                    ? 'bg-primary text-ink'
                    : 'bg-butter text-ink'
              }`}
            >
              {STATUS_BADGE[enquiry.status]}
            </span>
          </div>
          <p className="mt-1 text-sm font-semibold text-ink">
            {enquiry.customerName} · {enquiry.whatsapp}
          </p>
          <p className="text-sm text-ink/70">
            Needed {formatDayDate(enquiry.neededDate)} · {enquiry.weightKg} kg
            {enquiry.servings ? ` (~${enquiry.servings} servings)` : ''} ·{' '}
            {enquiry.eggless ? 'Eggless' : 'Regular'}
          </p>
        </div>

        {enquiry.quotePaise !== undefined && (
          <div className="text-right">
            <p className="font-display text-lg font-bold text-ink">
              {formatInr(enquiry.quotePaise)}
            </p>
            {enquiry.depositPaise ? (
              <p className="text-sm text-ink/70">Deposit {formatInr(enquiry.depositPaise)}</p>
            ) : null}
          </div>
        )}
      </div>

      <p className="rounded-[var(--radius-tile)] bg-butter/40 px-3 py-1.5 text-sm text-ink/85">
        {enquiry.method === 'delivery'
          ? `Delivery · ${zoneLabel ?? 'Zone TBD'}${enquiry.address ? ` — ${enquiry.address}` : ''}`
          : `Pickup · ${shop.area}`}
      </p>

      <div className="space-y-1 text-sm text-ink/85">
        <p>
          <span className="font-semibold text-ink">Flavour:</span> {enquiry.flavour}
        </p>
        {enquiry.budget && (
          <p>
            <span className="font-semibold text-ink">Budget:</span> {enquiry.budget}
          </p>
        )}
        {enquiry.company && (
          <p>
            <span className="font-semibold text-ink">Company:</span> {enquiry.company}
            {enquiry.quantity ? ` (${enquiry.quantity} qty)` : ''}
          </p>
        )}
        {enquiry.notes && <p className="text-ink/80">{enquiry.notes}</p>}
      </div>

      <ReferencePhotos urls={enquiry.photoUrls} label="Enquiry reference" />

      {enquiry.status !== 'won' && enquiry.status !== 'lost' && (
        <QuoteForm shop={shop} enquiry={enquiry} onSaveQuote={onSaveQuote} />
      )}

      {enquiry.status === 'quoted' && (
        <EnquiryConvertPanel shop={shop} enquiry={enquiry} onConvert={onConvert} />
      )}

      {enquiry.status === 'won' && linkedOrder && (
        <div className="flex items-center justify-between rounded-[var(--radius-tile)] bg-success/10 px-3 py-2 text-sm font-semibold text-success-ink">
          <span>Order {linkedOrder.code} created</span>
          <span className="flex items-center gap-3">
            <a
              href={buildWhatsAppQuoteUrl(shop, enquiry, { order: linkedOrder, origin: browserOrigin() })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp link
            </a>
            <Link href={orderStatusPath(shop.slug, linkedOrder)} className="underline">
              View order
            </Link>
          </span>
        </div>
      )}
      <div className="flex justify-end print:hidden">
        <BlockNumberButton phone={enquiry.whatsapp} />
      </div>
    </article>
  );
}
