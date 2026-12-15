'use client';

import { fieldClass, labelClass } from '@/components/signup/SimpleProductFields';
import type { StepProps } from '@/components/signup/steps/types';

/** Screen 3: the FSSAI registration number shown on the shop page. */
export function FssaiStep({ state, update }: StepProps) {
  return (
    <div className="space-y-2">
      <label htmlFor="su-fssai" className={labelClass}>FSSAI number</label>
      <input id="su-fssai" className={fieldClass} inputMode="numeric" maxLength={20} value={state.fssai} onChange={(e) => update({ fssai: e.target.value })} />
      <p className="text-sm text-ink/80">
        Don&apos;t have one yet? Apply on foscos.fssai.gov.in — it&apos;s needed to sell food online.
      </p>
    </div>
  );
}
