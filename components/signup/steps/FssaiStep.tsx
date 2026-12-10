import { fieldClass, hintClass, labelClass, type StepProps } from '@/components/signup/steps/ui';

/** Screen 3: FSSAI number (required to sell food online). */
export function FssaiStep({ state, update }: StepProps) {
  return (
    <div className="space-y-4">
      <label className={labelClass}>
        <span>FSSAI number</span>
        <input
          className={fieldClass}
          inputMode="numeric"
          value={state.fssai}
          onChange={(e) => update({ fssai: e.target.value.replace(/\D/g, '').slice(0, 14) })}
        />
      </label>
      <p className={hintClass}>
        Don&apos;t have one yet? Apply on foscos.fssai.gov.in — it&apos;s needed to sell food online.
      </p>
    </div>
  );
}
