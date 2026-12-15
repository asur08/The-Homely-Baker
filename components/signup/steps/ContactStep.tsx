'use client';

import { fieldClass, labelClass } from '@/components/signup/SimpleProductFields';
import type { StepProps } from '@/components/signup/steps/types';

/** Screen 2: where orders arrive (WhatsApp), where money arrives (UPI), and the area you bake in. */
export function ContactStep({ state, update }: StepProps) {
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="su-wa" className={labelClass}>WhatsApp number</label>
        <input id="su-wa" className={fieldClass} inputMode="tel" value={state.whatsapp} onChange={(e) => update({ whatsapp: e.target.value })} placeholder="98xxx xxxxx" />
      </div>
      <div>
        <label htmlFor="su-upi" className={labelClass}>UPI ID</label>
        <input id="su-upi" className={fieldClass} value={state.upiId} onChange={(e) => update({ upiId: e.target.value.trim() })} placeholder="yourname@okbank" />
      </div>
      <div>
        <label htmlFor="su-area" className={labelClass}>Area or locality</label>
        <input id="su-area" className={fieldClass} value={state.area} maxLength={60} onChange={(e) => update({ area: e.target.value })} />
      </div>
    </div>
  );
}
