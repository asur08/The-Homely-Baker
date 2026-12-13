'use client';

import { formatDayDate } from '@/lib/format';
import Link from 'next/link';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { buildWhatsAppEnquiryUrl } from '@/lib/whatsapp';
import type { Enquiry, ShopConfig } from '@/lib/types';

interface EnquirySuccessCardProps {
  shop: ShopConfig;
  enquiry: Enquiry;
  onReset: () => void;
}

/**
 * Confirmation card after submitting a custom cake enquiry with direct WhatsApp trigger.
 */
export function EnquirySuccessCard({ shop, enquiry, onReset }: EnquirySuccessCardProps) {
  const waUrl = buildWhatsAppEnquiryUrl(shop, enquiry);

  return (
    <div className="space-y-5 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-6 shadow-[var(--shadow-warm)]">
      <div className="flex items-start gap-3">
        <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success/15 text-success-ink">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Request sent to {shop.name}</h2>
          <p className="mt-1 text-sm text-ink/75">
            Every detail is noted, {enquiry.customerName}. Send it on WhatsApp so {shop.name} can
            reply with your custom quote.
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 rounded-[var(--radius-tile)] border border-ink/10 bg-butter/40 p-4 text-xs">
        <div>
          <dt className="text-ink/75">Occasion</dt>
          <dd className="font-semibold text-ink">{enquiry.occasion}</dd>
        </div>
        <div>
          <dt className="text-ink/75">Needed on</dt>
          <dd className="font-semibold text-ink">{formatDayDate(enquiry.neededDate)}</dd>
        </div>
        <div>
          <dt className="text-ink/75">Weight & diet</dt>
          <dd className="font-semibold text-ink">
            {enquiry.weightKg} kg · {enquiry.eggless ? 'Eggless' : 'Regular'}
          </dd>
        </div>
        <div>
          <dt className="text-ink/75">Flavour</dt>
          <dd className="font-semibold text-ink">{enquiry.flavour}</dd>
        </div>
      </dl>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-success px-5 py-3 text-sm font-semibold text-cream transition-transform duration-150 hover:-translate-y-0.5"
        >
          <MessageCircle className="h-4 w-4" />
          Send on WhatsApp
        </a>
        <button
          type="button"
          onClick={onReset}
          className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold text-ink hover:bg-butter"
        >
          New enquiry
        </button>
      </div>

      <div className="text-center">
        <Link
          href={`/s/${shop.slug}/menu`}
          className="text-xs font-semibold text-ink/75 underline-offset-2 hover:text-ink hover:underline"
        >
          Back to menu
        </Link>
      </div>
    </div>
  );
}
