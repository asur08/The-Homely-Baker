'use client';

import { fieldClass, labelClass } from '@/components/signup/SimpleProductFields';
import { POLICY_PRESETS } from '@/lib/schemas';

export interface RulesDraft {
  customLeadDays: string;
  closedDays: number[];
  sameDayCutoff: string;
  /** `id` keeps an existing slot or area's id when editing settings; new rows have none. */
  slots: { id?: string; label: string; capacity: string }[];
  zones: { id?: string; label: string; fee: string }[];
  policyChoice: number | 'custom' | 'none';
  policyCustom: string;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const small = 'rounded-full border border-ink/20 px-3 py-1 text-sm disabled:opacity-50';

/** Notice days, closed days, cut-off, time slots, delivery areas and cancellation policy. */
export function RulesFields({ value, onChange, disabled }: { value: RulesDraft; onChange: (patch: Partial<RulesDraft>) => void; disabled?: boolean }) {
  const setSlot = (i: number, patch: Partial<RulesDraft['slots'][number]>) =>
    onChange({ slots: value.slots.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const setZone = (i: number, patch: Partial<RulesDraft['zones'][number]>) =>
    onChange({ zones: value.zones.map((z, j) => (j === i ? { ...z, ...patch } : z)) });
  return (
    <fieldset disabled={disabled} className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="ru-lead" className={labelClass}>Days of notice you need</label>
          <input id="ru-lead" className={fieldClass} inputMode="numeric" value={value.customLeadDays} onChange={(e) => onChange({ customLeadDays: e.target.value })} />
        </div>
        <div>
          <label htmlFor="ru-cutoff" className={labelClass}>Same-day orders close at</label>
          <input id="ru-cutoff" type="time" className={fieldClass} value={value.sameDayCutoff} onChange={(e) => onChange({ sameDayCutoff: e.target.value })} />
        </div>
      </div>
      <div>
        <p className={labelClass}>Days you don&apos;t bake</p>
        <div className="mt-1 flex flex-wrap gap-2">
          {DAYS.map((d, i) => (
            <label key={d} className="flex items-center gap-1 text-sm">
              <input
                type="checkbox"
                checked={value.closedDays.includes(i)}
                onChange={(e) => onChange({ closedDays: e.target.checked ? [...value.closedDays, i].sort() : value.closedDays.filter((x) => x !== i) })}
              />
              {d}
            </label>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <p className={labelClass}>Pickup or delivery times (orders per slot)</p>
        {value.slots.map((s, i) => (
          <div key={i} className="flex gap-2">
            <input aria-label={`Slot ${i + 1} name`} className={fieldClass} value={s.label} onChange={(e) => setSlot(i, { label: e.target.value })} />
            <input aria-label={`Slot ${i + 1} orders`} className={`${fieldClass} w-20`} inputMode="numeric" value={s.capacity} onChange={(e) => setSlot(i, { capacity: e.target.value })} />
            <button type="button" className={small} disabled={value.slots.length <= 1} onClick={() => onChange({ slots: value.slots.filter((_, j) => j !== i) })}>Remove</button>
          </div>
        ))}
        <button type="button" className={small} disabled={value.slots.length >= 6} onClick={() => onChange({ slots: [...value.slots, { label: '', capacity: '5' }] })}>Add a time</button>
      </div>
      <div className="space-y-2">
        <p className={labelClass}>Delivery areas and fee in ₹ (leave empty for pickup only)</p>
        {value.zones.map((z, i) => (
          <div key={i} className="flex gap-2">
            <input aria-label={`Delivery place ${i + 1}`} className={fieldClass} value={z.label} onChange={(e) => setZone(i, { label: e.target.value })} />
            <input aria-label={`Delivery place ${i + 1} fee`} className={`${fieldClass} w-24`} inputMode="numeric" value={z.fee} onChange={(e) => setZone(i, { fee: e.target.value })} />
            <button type="button" className={small} onClick={() => onChange({ zones: value.zones.filter((_, j) => j !== i) })}>Remove</button>
          </div>
        ))}
        <button type="button" className={small} disabled={value.zones.length >= 10} onClick={() => onChange({ zones: [...value.zones, { label: '', fee: '' }] })}>Add a delivery place</button>
      </div>
      <div className="space-y-2">
        <p className={labelClass}>Cancellation policy</p>
        {POLICY_PRESETS.map((text, i) => (
          <label key={i} className="flex items-start gap-2 text-sm">
            <input type="radio" name="ru-policy" checked={value.policyChoice === i} onChange={() => onChange({ policyChoice: i })} />
            <span>{text}</span>
          </label>
        ))}
        <label className="flex items-start gap-2 text-sm">
          <input type="radio" name="ru-policy" checked={value.policyChoice === 'custom'} onChange={() => onChange({ policyChoice: 'custom' })} />
          <span>Write my own</span>
        </label>
        {value.policyChoice === 'custom' && (
          <textarea aria-label="Your cancellation policy" className={fieldClass} rows={3} maxLength={600} value={value.policyCustom} onChange={(e) => onChange({ policyCustom: e.target.value })} />
        )}
      </div>
    </fieldset>
  );
}
