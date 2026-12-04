'use client';

import { useState } from 'react';
import { ArrowRight, ChevronDown, MessageCircle } from 'lucide-react';
import { buildWhatsAppQuoteUrl } from '@/lib/whatsapp';
import type { ConvertEnquiryOverrides } from '@/lib/repo/types';
import type { Enquiry, Order, ShopConfig } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';

interface EnquiryConvertPanelProps {
  shop: ShopConfig;
  enquiry: Enquiry;
  onConvert: (enquiryId: string, overrides?: ConvertEnquiryOverrides) => Promise<Order | null>;
}

/**
 * 1-tap Convert to Order controls with optional slot override and delivery-only address override.
 */
export function EnquiryConvertPanel({ shop, enquiry, onConvert }: EnquiryConvertPanelProps) {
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
      if (
        enquiry.method === 'delivery' &&
        address.trim() &&
        address.trim() !== (enquiry.address ?? '')
      ) {
        overrides.address = address.trim();
      }
      await onConvert(enquiry.id, Object.keys(overrides).length > 0 ? overrides : undefined);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to convert enquiry.', 'accent');
    } finally {
      setConverting(false);
    }
  };

  return (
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
        {enquiry.method === 'delivery' ? 'Optional slot / address override' : 'Optional slot override'}
      </button>

      {showOverrides && (
        <div
          className={`grid gap-2 rounded-[var(--radius-tile)] border border-ink/10 bg-butter/30 p-2.5 ${
            enquiry.method === 'delivery' ? 'sm:grid-cols-2' : ''
          }`}
        >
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
          {enquiry.method === 'delivery' && (
            <input
              type="text"
              aria-label="Override address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Address (optional)"
              className="rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-2.5 py-1.5 text-xs text-ink"
            />
          )}
        </div>
      )}
    </div>
  );
}
