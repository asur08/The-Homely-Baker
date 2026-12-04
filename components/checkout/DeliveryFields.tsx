'use client';

import { MapPin } from 'lucide-react';
import { formatInr } from '@/lib/format';
import type { DeliveryZone } from '@/lib/types';

interface DeliveryFieldsProps {
  zones: DeliveryZone[];
  zone: string;
  address: string;
  landmark: string;
  onChange: (patch: { zone?: string; address?: string; landmark?: string }) => void;
}

/**
 * Zone chips, delivery address, and landmark inputs shown when delivery is selected.
 */
export function DeliveryFields({
  zones,
  zone,
  address,
  landmark,
  onChange,
}: DeliveryFieldsProps) {
  return (
    <div className="space-y-3 rounded-[var(--radius-tile)] border border-ink/15 bg-butter/35 p-3.5">
      <div className="space-y-1.5">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
          <MapPin className="h-3.5 w-3.5 text-accent" />
          Delivery zone
        </span>
        <div className="flex flex-wrap gap-2">
          {zones.map((item) => {
            const active = zone === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ zone: item.id })}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-ink bg-ink text-cream'
                    : 'border-ink/20 bg-cream text-ink hover:bg-butter'
                }`}
              >
                {item.label} · {formatInr(item.feePaise)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="checkout-address" className="block text-xs font-semibold text-ink">
          Delivery address
        </label>
        <input
          id="checkout-address"
          type="text"
          value={address}
          onChange={(e) => onChange({ address: e.target.value })}
          placeholder="Flat / house no., street, apartment name"
          className="w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3 py-2 text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="checkout-landmark" className="block text-xs font-medium text-ink/80">
          Landmark (optional)
        </label>
        <input
          id="checkout-landmark"
          type="text"
          value={landmark}
          onChange={(e) => onChange({ landmark: e.target.value })}
          placeholder="Near junction, gate, or school"
          className="w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3 py-2 text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none"
        />
      </div>
    </div>
  );
}
