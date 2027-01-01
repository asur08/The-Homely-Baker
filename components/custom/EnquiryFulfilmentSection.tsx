'use client';

import { Store, Truck } from 'lucide-react';
import { offersDelivery } from '@/lib/delivery';
import type { FulfilmentMethod, LatLng, ShopConfig } from '@/lib/types';
import { DeliveryFields } from '@/components/checkout/DeliveryFields';

export interface EnquiryContactValues {
  method: FulfilmentMethod;
  pin?: LatLng;
  pincode: string;
  address: string;
  landmark: string;
  customerName: string;
  whatsapp: string;
}

interface EnquiryFulfilmentSectionProps {
  shop: ShopConfig;
  values: EnquiryContactValues;
  inputClass: string;
  onChange: (patch: Partial<EnquiryContactValues>) => void;
}

/**
 * Pickup/delivery selector, optional quote address fields, and guest contact inputs.
 */
export function EnquiryFulfilmentSection({
  shop,
  values,
  inputClass,
  onChange,
}: EnquiryFulfilmentSectionProps) {
  return (
    <>
      <div className="space-y-3 border-t border-ink/10 pt-4">
        <p className="text-xs font-semibold text-ink">Pickup or delivery</p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            aria-pressed={values.method === 'pickup'}
            onClick={() => onChange({ method: 'pickup' })}
            className={`flex items-center gap-2 rounded-[var(--radius-tile)] border px-3.5 py-2.5 text-xs font-semibold ${
              values.method === 'pickup'
                ? 'border-ink bg-primary/50 text-ink'
                : 'border-ink/15 text-ink/80'
            }`}
          >
            <Store className="h-4 w-4 text-accent" /> Pickup ({shop.area})
          </button>
          <button
            type="button"
            disabled={!offersDelivery(shop)}
            aria-pressed={values.method === 'delivery'}
            onClick={() => onChange({ method: 'delivery' })}
            className={`flex items-center gap-2 rounded-[var(--radius-tile)] border px-3.5 py-2.5 text-xs font-semibold disabled:opacity-50 ${
              values.method === 'delivery'
                ? 'border-ink bg-primary/50 text-ink'
                : 'border-ink/15 text-ink/80'
            }`}
          >
            <Truck className="h-4 w-4 text-accent" /> Delivery
          </button>
        </div>

        {values.method === 'delivery' && offersDelivery(shop) && (
          <DeliveryFields shop={shop} subtotalPaise={0} values={values} onChange={onChange} />
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="enquiry-name" className="block text-xs font-semibold text-ink">
            Your name
          </label>
          <input
            id="enquiry-name"
            type="text"
            value={values.customerName}
            onChange={(e) => onChange({ customerName: e.target.value })}
            placeholder="Full name"
            className={inputClass}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="enquiry-whatsapp" className="block text-xs font-semibold text-ink">
            WhatsApp number
          </label>
          <input
            id="enquiry-whatsapp"
            type="tel"
            inputMode="numeric"
            value={values.whatsapp}
            onChange={(e) => onChange({ whatsapp: e.target.value })}
            placeholder="10-digit mobile (e.g. 9847012345)"
            className={inputClass}
          />
        </div>
      </div>
    </>
  );
}
