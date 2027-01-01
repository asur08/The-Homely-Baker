'use client';

import dynamic from 'next/dynamic';
import { MapPin, MessageCircle } from 'lucide-react';
import { formatInr } from '@/lib/format';
import { formatKm, needsDeliveryPin, quoteDelivery } from '@/lib/delivery';
import { toWhatsAppNumber } from '@/lib/phone';
import type { LatLng, ShopConfig } from '@/lib/types';

// Leaflet touches `window`, so the map is only made in the browser.
const SpotPicker = dynamic(() => import('@/components/map/SpotPicker').then((m) => m.SpotPicker), {
  ssr: false,
  loading: () => <div className="h-52 w-full animate-pulse rounded-[var(--radius-tile)] bg-butter/50" />,
});

export interface DeliveryFieldValues {
  pin?: LatLng;
  pincode: string;
  address: string;
  landmark: string;
}

interface DeliveryFieldsProps {
  shop: ShopConfig;
  subtotalPaise: number;
  values: DeliveryFieldValues;
  onChange: (patch: Partial<DeliveryFieldValues>) => void;
}

const inputClass =
  'w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3 py-2 text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none';

/** The delivery fee line under the map, or why delivery can't be done. */
export function DeliveryQuoteLine({ shop, subtotalPaise, pin }: { shop: ShopConfig; subtotalPaise: number; pin?: LatLng }) {
  const quote = quoteDelivery(shop, { pin, subtotalPaise });
  if (quote.kind === 'needs_pin') {
    return <p className="text-xs text-ink/75">Mark your delivery address on the map to see the fee.</p>;
  }
  if (quote.kind === 'outside') {
    const askText = `Hi ${shop.name}! My address is about ${formatKm(quote.distanceKm)} from you. Could you deliver there, or is pickup better?`;
    return (
      <div className="space-y-2">
        <p data-testid="delivery-outside" className="text-xs font-medium text-accent">
          This address is about {formatKm(quote.distanceKm)} away. {shop.name} delivers within{' '}
          {formatKm(quote.maxKm)} of {shop.area}. You can pick up instead, or message the baker.
        </p>
        {shop.whatsapp && (
          <a
            data-testid="delivery-outside-message"
            href={`https://wa.me/${toWhatsAppNumber(shop.whatsapp)}?text=${encodeURIComponent(askText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3 text-sm font-semibold text-ink"
          >
            <MessageCircle className="h-4 w-4 text-accent" />
            Message the baker
          </a>
        )}
      </div>
    );
  }
  if (quote.kind === 'pending') {
    return (
      <p data-testid="delivery-quote" className="text-xs text-ink/80">
        {quote.distanceKm !== undefined ? `${formatKm(quote.distanceKm)} · ` : ''}
        {shop.name} will confirm the delivery fee before you pay.
      </p>
    );
  }
  if (quote.kind === 'fee') {
    return (
      <p data-testid="delivery-quote" className="text-xs font-semibold text-ink">
        {formatKm(quote.distanceKm)} · Delivery {quote.free ? 'free' : formatInr(quote.feePaise)}
      </p>
    );
  }
  return null;
}

/**
 * Map pin, pincode, address and landmark shown when delivery is picked. The fee follows the pin.
 */
export function DeliveryFields({ shop, subtotalPaise, values, onChange }: DeliveryFieldsProps) {
  const withPin = needsDeliveryPin(shop);
  return (
    <div className="space-y-3 rounded-[var(--radius-tile)] border border-ink/15 bg-butter/35 p-3.5">
      {withPin && (
        <div className="space-y-1.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
            <MapPin className="h-3.5 w-3.5 text-accent" />
            Where should it go?
          </span>
          <SpotPicker
            value={values.pin}
            start={shop.location}
            onChange={(pin) => onChange({ pin })}
            label="Delivery address map. Drag the pin or tap the map."
            hint="Drag the pin to the door, or tap the map."
          />
        </div>
      )}
      <DeliveryQuoteLine shop={shop} subtotalPaise={subtotalPaise} pin={values.pin} />

      <div className="space-y-1">
        <label htmlFor="checkout-address" className="block text-xs font-semibold text-ink">
          Delivery address
        </label>
        <input
          id="checkout-address"
          type="text"
          value={values.address}
          onChange={(e) => onChange({ address: e.target.value })}
          placeholder="Flat / house no., street, apartment name"
          autoComplete="street-address"
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <label htmlFor="checkout-pincode" className="block text-xs font-semibold text-ink">
            Pincode
          </label>
          <input
            id="checkout-pincode"
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            value={values.pincode}
            onChange={(e) => onChange({ pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
            placeholder="682001"
            className={inputClass}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="checkout-landmark" className="block text-xs font-medium text-ink/80">
            Landmark (optional)
          </label>
          <input
            id="checkout-landmark"
            type="text"
            value={values.landmark}
            onChange={(e) => onChange({ landmark: e.target.value })}
            placeholder="Near junction or school"
            className={inputClass}
          />
        </div>
      </div>
    </div>
  );
}
