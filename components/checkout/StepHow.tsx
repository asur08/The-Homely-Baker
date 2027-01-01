'use client';

import { SHEET_ACTIONS } from '@/components/checkout/sheet';
import { useState } from 'react';
import { Clock, Store, Truck } from 'lucide-react';
import { formatInr, formatTime12h } from '@/lib/format';
import type { LeadTimeResult } from '@/lib/lead-time';
import type { SlotAvailability } from '@/lib/slots';
import { deliveryModeFor, formatKm, maxDeliveryKm, needsDeliveryPin, offersDelivery, quoteDelivery } from '@/lib/delivery';
import type { FulfilmentMethod, LatLng, ShopConfig } from '@/lib/types';
import { DeliveryFields } from '@/components/checkout/DeliveryFields';

export interface StepHowValues {
  method: FulfilmentMethod;
  address: string;
  landmark: string;
  pincode: string;
  /** The customer's map pin (shops with a spot). */
  pin?: LatLng;
  fulfilDate: string;
  slotId: string;
}

/** The short line under "Delivery" on the method button. */
function deliveryButtonNote(shop: ShopConfig): string {
  const maxKm = maxDeliveryKm(shop);
  if (deliveryModeFor(shop) === 'distance' && maxKm !== undefined) return `Within ${formatKm(maxKm)}`;
  return 'Fee confirmed by baker';
}

interface StepHowProps {
  shop: ShopConfig;
  subtotalPaise: number;
  leadTime: LeadTimeResult;
  slots: SlotAvailability[];
  values: StepHowValues;
  onChange: (patch: Partial<StepHowValues>) => void;
  onNext: () => void;
}

/**
 * Checkout Step 1: fulfilment method (pickup/delivery), zone & address, date, and slot picker.
 */
export function StepHow({
  shop,
  subtotalPaise,
  leadTime,
  slots,
  values,
  onChange,
  onNext,
}: StepHowProps) {
  const [error, setError] = useState<string | null>(null);
  const hasZones = offersDelivery(shop);
  const deliveryAllowed = hasZones && subtotalPaise >= shop.minDeliveryOrderPaise;
  const shortfallPaise = Math.max(0, shop.minDeliveryOrderPaise - subtotalPaise);

  const handleSelectMethod = (method: FulfilmentMethod) => {
    if (method === 'delivery' && !deliveryAllowed) return;
    setError(null);
    onChange({ method });
  };

  const handleContinue = () => {
    if (!leadTime.days.some((d) => d.date === values.fulfilDate && d.enabled)) {
      setError('Please pick an available fulfilment date.');
      return;
    }
    if (!slots.some((s) => s.id === values.slotId && !s.full)) {
      setError('Please pick an available time slot.');
      return;
    }
    if (values.method === 'delivery') {
      if (needsDeliveryPin(shop) && !values.pin) {
        setError('Please mark your delivery address on the map.');
        return;
      }
      const quote = quoteDelivery(shop, { pin: values.pin, subtotalPaise });
      if (quote.kind === 'outside') {
        setError(`This address is outside ${shop.name}'s delivery area. Please pick up instead, or message the baker.`);
        return;
      }
      if (!/^[1-9]\d{5}$/.test(values.pincode)) {
        setError('Please enter your 6-digit pincode.');
        return;
      }
      if (values.address.trim().length < 5) {
        setError('Please enter your full delivery address (at least 5 characters).');
        return;
      }
    }
    setError(null);
    onNext();
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink/70">
          Pickup or delivery
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            aria-pressed={values.method === 'pickup'}
            onClick={() => handleSelectMethod('pickup')}
            className={`flex flex-col items-start gap-1 rounded-[var(--radius-tile)] border p-3 text-left transition-colors ${
              values.method === 'pickup'
                ? 'border-ink bg-primary/50 text-ink'
                : 'border-ink/15 bg-cream text-ink/80 hover:bg-butter/40'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <Store className="h-4 w-4 text-accent" />
              Pickup
            </span>
            <span className="text-xs text-ink/70">Free · {shop.area}</span>
          </button>

          <button
            type="button"
            disabled={!deliveryAllowed}
            aria-pressed={values.method === 'delivery'}
            onClick={() => handleSelectMethod('delivery')}
            className={`flex flex-col items-start gap-1 rounded-[var(--radius-tile)] border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
              values.method === 'delivery'
                ? 'border-ink bg-primary/50 text-ink'
                : 'border-ink/15 bg-cream text-ink/80 hover:bg-butter/40'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <Truck className="h-4 w-4 text-accent" />
              Delivery
            </span>
            <span className="text-xs text-ink/70">
              {!hasZones
                ? 'Pickup only'
                : deliveryAllowed
                  ? deliveryButtonNote(shop)
                  : `Add ${formatInr(shortfallPaise)} more for delivery`}
            </span>
          </button>
        </div>
        {values.method === 'pickup' && (
          <p className="text-xs text-ink/75">Exact address and map link after the baker confirms.</p>
        )}
        {/* A calm note while pickup is chosen; the warning colour only once delivery is picked (audit F13). */}
        {hasZones && !deliveryAllowed && (
          <p
            data-testid="delivery-minimum-note"
            className={`text-sm ${values.method === 'delivery' ? 'font-medium text-accent' : 'text-ink/75'}`}
          >
            Add {formatInr(shortfallPaise)} more to unlock delivery (minimum{' '}
            {formatInr(shop.minDeliveryOrderPaise)}). Pickup has no minimum.
          </p>
        )}
      </div>

      {values.method === 'delivery' && (
        <DeliveryFields shop={shop} subtotalPaise={subtotalPaise} values={values} onChange={onChange} />
      )}

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-ink/75">Select date</p>
          {leadTime.reasonItemName && leadTime.reasonHours > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] text-ink/70">
              <Clock className="h-3 w-3 text-accent" />
              {leadTime.reasonItemName} needs {leadTime.reasonHours}h
            </span>
          )}
        </div>
        <p className="text-[11px] text-ink/70">
          {shop.hours} · Same-day cut-off {formatTime12h(shop.sameDayCutoff)} IST
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {leadTime.days.slice(0, 9).map((day) => {
            const active = values.fulfilDate === day.date && day.enabled;
            return (
              <button
                key={day.date}
                type="button"
                disabled={!day.enabled}
                aria-pressed={active}
                onClick={() => onChange({ fulfilDate: day.date })}
                className={`flex min-h-14 flex-col items-start justify-center rounded-[var(--radius-tile)] border px-3 py-2 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:bg-ink/5 disabled:opacity-55 ${
                  active
                    ? 'border-ink bg-ink text-cream'
                    : 'border-ink/15 bg-cream text-ink hover:bg-butter/50'
                }`}
              >
                <span className="font-semibold">{day.label}</span>
                {!day.enabled && day.disabledReason && (
                  <span className="text-[11px] text-accent">{day.disabledReason}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-ink/75">Select slot</p>
        <div className="flex flex-wrap gap-2">
          {slots.map((slot) => {
            const active = values.slotId === slot.id && !slot.full;
            return (
              <button
                key={slot.id}
                type="button"
                disabled={slot.full}
                aria-pressed={active}
                onClick={() => onChange({ slotId: slot.id })}
                className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  active
                    ? 'border-ink bg-ink text-cream'
                    : 'border-ink/20 bg-cream text-ink hover:bg-butter'
                }`}
              >
                {slot.label} · {slot.full ? 'Full' : `${slot.remaining} left`}
              </button>
            );
          })}
        </div>
      </div>

      {error && <p className="text-xs font-medium text-accent">{error}</p>}

      <div data-testid="sheet-actions" className={SHEET_ACTIONS}>
        <button
          type="button"
          onClick={handleContinue}
          className="w-full rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream transition-transform duration-150 hover:-translate-y-0.5"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
