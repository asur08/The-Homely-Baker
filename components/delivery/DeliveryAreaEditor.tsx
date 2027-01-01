'use client';

import dynamic from 'next/dynamic';
import { MAX_DELIVERY_BANDS } from '@/lib/delivery';
import type { BandRow, DeliveryAreaDraft } from '@/lib/delivery-area-form';

const SpotPicker = dynamic(() => import('@/components/map/SpotPicker').then((m) => m.SpotPicker), {
  ssr: false,
  loading: () => <div className="h-52 w-full animate-pulse rounded-lg bg-ink/5" />,
});

const small = 'rounded-lg border border-ink/20 bg-white px-2 py-2 text-sm disabled:opacity-60';

interface DeliveryAreaEditorProps {
  draft: DeliveryAreaDraft;
  disabled?: boolean;
  onChange: (patch: Partial<DeliveryAreaDraft>) => void;
}

/**
 * Sign-up and Settings: whether the shop delivers, its spot on the map, and the distance bands
 * ("up to 3 km ₹40") or, with "I'll confirm the fee", just how far.
 */
export function DeliveryAreaEditor({ draft, disabled = false, onChange }: DeliveryAreaEditorProps) {
  const setBand = (i: number, patch: Partial<BandRow>) =>
    onChange({ bands: draft.bands.map((b, j) => (j === i ? { ...b, ...patch } : b)) });

  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className="text-sm font-medium">Delivery</legend>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={draft.offersDelivery}
          onChange={(e) => onChange({ offersDelivery: e.target.checked })}
        />
        I deliver orders (leave off for pickup only)
      </label>

      {draft.offersDelivery && (
        <>
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Where is your kitchen?</p>
            <SpotPicker
              value={draft.location}
              onChange={(location) => onChange({ location })}
              locateLabel="I'm at my kitchen: use my location"
              label="Your kitchen on the map. Drag the pin or tap the map."
              hint="Fees are worked out from this spot."
            />
            {!draft.location && <p className="text-xs text-ink/70">Tap the map or use your location to mark it.</p>}
          </div>

          <label className="flex min-h-11 items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={draft.feeByBaker}
              onChange={(e) => onChange({ feeByBaker: e.target.checked })}
            />
            <span>
              I&apos;ll confirm the fee for each delivery
              <span className="block text-xs text-ink/70">
                Good for tall or fragile cakes. Customers see the fee once you set it, before they pay.
              </span>
            </span>
          </label>

          {draft.feeByBaker ? (
            <label className="flex items-center gap-2 text-sm">
              <span>I deliver up to</span>
              <input
                aria-label="Furthest delivery (km)"
                inputMode="decimal"
                className={`${small} w-20`}
                value={draft.maxKmText}
                onChange={(e) => onChange({ maxKmText: e.target.value })}
              />
              <span>km away</span>
            </label>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-medium">Delivery fee by distance</p>
              {draft.bands.map((band, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
                  <span>Up to</span>
                  <input
                    aria-label={`Band ${i + 1} distance (km)`}
                    inputMode="decimal"
                    className={`${small} w-16`}
                    value={band.kmText}
                    onChange={(e) => setBand(i, { kmText: e.target.value })}
                  />
                  <span>km</span>
                  <input
                    aria-label={`Band ${i + 1} fee (₹)`}
                    inputMode="numeric"
                    placeholder="₹ fee"
                    className={`${small} w-20`}
                    value={band.feeText}
                    onChange={(e) => setBand(i, { feeText: e.target.value })}
                  />
                  {draft.bands.length > 1 && (
                    <button
                      type="button"
                      className="inline-flex min-h-11 items-center text-sm underline"
                      onClick={() => onChange({ bands: draft.bands.filter((_, j) => j !== i) })}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
              {draft.bands.length < MAX_DELIVERY_BANDS && (
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center text-sm font-semibold underline"
                  onClick={() => onChange({ bands: [...draft.bands, { kmText: '', feeText: '' }] })}
                >
                  Add a band
                </button>
              )}
              <p className="text-xs text-ink/70">
                The last band is the furthest you go. Further away, customers can only pick up.
              </p>
              <label className="flex flex-wrap items-center gap-2 text-sm">
                <span>Free delivery for orders of ₹</span>
                <input
                  aria-label="Free delivery above (₹)"
                  inputMode="numeric"
                  placeholder="optional"
                  className={`${small} w-24`}
                  value={draft.freeAboveText}
                  onChange={(e) => onChange({ freeAboveText: e.target.value })}
                />
                <span>or more</span>
              </label>
            </div>
          )}
        </>
      )}
    </fieldset>
  );
}
