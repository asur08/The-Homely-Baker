import { fieldClass, hintClass, labelClass, type StepProps } from '@/components/signup/steps/ui';

/** Screen 2: WhatsApp number and UPI ID. */
export function ContactStep({ state, update }: StepProps) {
  return (
    <div className="space-y-4">
      <label className={labelClass}>
        <span>WhatsApp number</span>
        <input className={fieldClass} inputMode="tel" value={state.whatsapp} onChange={(e) => update({ whatsapp: e.target.value })} />
      </label>
      <label className={labelClass}>
        <span>UPI ID</span>
        <input className={fieldClass} value={state.upiId} onChange={(e) => update({ upiId: e.target.value.trim() })} />
      </label>
      <p className={hintClass}>Orders arrive on WhatsApp. Customers pay you straight to this UPI ID. We never touch the money.</p>
    </div>
  );
}
