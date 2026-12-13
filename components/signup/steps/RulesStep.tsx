'use client';

import { operatingHoursError } from '@/lib/format';
import { fieldClass, hintClass, labelClass, type StepProps } from '@/components/signup/steps/ui';
import { PolicyPicker } from '@/components/signup/PolicyPicker';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const small = 'rounded-lg border border-ink/20 bg-white px-2 py-2 text-sm';

/** Screen 4: area, notice, closed days, operating hours, cut-off, time slots, delivery areas and cancellation policy. */
export function RulesStep({ state, update }: StepProps) {
  const toggleDay = (d: number) =>
    update({ closedDays: state.closedDays.includes(d) ? state.closedDays.filter((x) => x !== d) : [...state.closedDays, d] });
  const hoursProblem = operatingHoursError(state.openTime, state.closeTime, state.sameDayCutoff);

  return (
    <div className="space-y-5">
      <label className={labelClass}>
        <span>Your area</span>
        <input className={fieldClass} placeholder="e.g. Kakkanad" value={state.area} onChange={(e) => update({ area: e.target.value })} />
      </label>

      <label className={labelClass}>
        <span>Notice needed (days)</span>
        <input
          type="number"
          min={0}
          max={30}
          className={fieldClass}
          value={state.customLeadDays}
          onChange={(e) => update({ customLeadDays: Math.max(0, Math.min(30, Number(e.target.value) || 0)) })}
        />
      </label>

      <div className="space-y-2">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className={labelClass}>
            <span>Opens at</span>
            <input type="time" className={fieldClass} value={state.openTime} onChange={(e) => update({ openTime: e.target.value })} />
          </label>
          <label className={labelClass}>
            <span>Closes at</span>
            <input type="time" className={fieldClass} value={state.closeTime} onChange={(e) => update({ closeTime: e.target.value })} />
          </label>
          <label className={labelClass}>
            <span>Same-day order cut-off</span>
            <input
              type="time"
              className={fieldClass}
              value={state.sameDayCutoff}
              onChange={(e) => update({ sameDayCutoff: e.target.value })}
            />
          </label>
        </div>
        <p className={hintClass}>
          Pickups and deliveries run until closing time. Orders placed after the cut-off schedule for tomorrow or later.
        </p>
        {hoursProblem && (
          <p role="alert" className="text-sm font-medium text-accent">
            {hoursProblem}
          </p>
        )}
      </div>

      <label className={labelClass}>
        <span>Advance customers pay by UPI (%)</span>
        <input
          type="number"
          min={0}
          max={100}
          className={fieldClass}
          value={state.advancePercent}
          onChange={(e) => update({ advancePercent: Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0))) })}
        />
        <span className={hintClass}>
          Customers see this at checkout and get a UPI link for it once you confirm. 0 means they pay in full after you confirm.
        </span>
      </label>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Closed on</legend>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((day, i) => (
            <label key={day} className="inline-flex items-center gap-1 text-sm">
              <input type="checkbox" checked={state.closedDays.includes(i)} onChange={() => toggleDay(i)} />
              {day}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Pickup and delivery times</legend>
        {state.slots.map((slot, i) => (
          <div key={i} className="flex gap-2">
            <input
              aria-label={`Time slot ${i + 1}`}
              className={`${small} flex-1`}
              value={slot.label}
              onChange={(e) => update({ slots: state.slots.map((s, j) => (j === i ? { ...s, label: e.target.value } : s)) })}
            />
            <input
              aria-label={`Orders in slot ${i + 1}`}
              type="number"
              min={1}
              max={100}
              className={`${small} w-20`}
              value={slot.capacity}
              onChange={(e) =>
                update({ slots: state.slots.map((s, j) => (j === i ? { ...s, capacity: Number(e.target.value) || 0 } : s)) })
              }
            />
            {state.slots.length > 1 && (
              <button type="button" className="text-sm underline" onClick={() => update({ slots: state.slots.filter((_, j) => j !== i) })}>
                Remove
              </button>
            )}
          </div>
        ))}
        {state.slots.length < 6 && (
          <button type="button" className="text-sm font-semibold underline" onClick={() => update({ slots: [...state.slots, { label: '', capacity: 5 }] })}>
            Add a time slot
          </button>
        )}
        <p className={hintClass}>The number is how many orders you can handle in that slot.</p>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Delivery areas (leave empty for pickup only)</legend>
        {state.zones.map((zone, i) => (
          <div key={i} className="flex gap-2">
            <input
              aria-label={`Delivery area ${i + 1}`}
              className={`${small} flex-1`}
              value={zone.label}
              onChange={(e) => update({ zones: state.zones.map((z, j) => (j === i ? { ...z, label: e.target.value } : z)) })}
            />
            <input
              aria-label={`Delivery fee ${i + 1} (₹)`}
              inputMode="numeric"
              placeholder="₹ fee"
              className={`${small} w-24`}
              value={zone.feeText}
              onChange={(e) => update({ zones: state.zones.map((z, j) => (j === i ? { ...z, feeText: e.target.value } : z)) })}
            />
            <button type="button" className="text-sm underline" onClick={() => update({ zones: state.zones.filter((_, j) => j !== i) })}>
              Remove
            </button>
          </div>
        ))}
        {state.zones.length < 10 && (
          <button type="button" className="text-sm font-semibold underline" onClick={() => update({ zones: [...state.zones, { label: '', feeText: '' }] })}>
            Add a delivery area
          </button>
        )}
      </fieldset>

      <PolicyPicker
        choice={state.policyChoice}
        custom={state.customPolicy}
        onChange={(policyChoice, customPolicy) => update({ policyChoice, customPolicy })}
      />
    </div>
  );
}
