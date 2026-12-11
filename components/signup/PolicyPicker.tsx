'use client';

import { POLICY_PRESETS } from '@/lib/schemas';

export type PolicyChoice = number | 'custom' | 'none';

interface PolicyPickerProps {
  choice: PolicyChoice;
  custom: string;
  onChange: (choice: PolicyChoice, custom: string) => void;
}

/** Cancellation and refund policy: a preset, your own words, or none. Used at sign-up and in Settings. */
export function PolicyPicker({ choice, custom, onChange }: PolicyPickerProps) {
  return (
    <fieldset className="space-y-0.5">
      <legend className="text-sm font-medium">Cancellation and refund policy</legend>
      {POLICY_PRESETS.map((text, i) => (
        <label key={i} className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5 text-sm">
          <input type="radio" name="policy" checked={choice === i} onChange={() => onChange(i, custom)} className="mt-0.5 h-5 w-5 shrink-0 accent-current" />
          <span>{text}</span>
        </label>
      ))}
      <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5 text-sm">
        <input type="radio" name="policy" checked={choice === 'custom'} onChange={() => onChange('custom', custom)} className="mt-0.5 h-5 w-5 shrink-0 accent-current" />
        <span>Write my own</span>
      </label>
      {choice === 'custom' && (
        <textarea
          aria-label="Your cancellation policy"
          maxLength={600}
          className="w-full rounded-xl border border-ink/20 bg-white p-3 text-sm"
          value={custom}
          onChange={(e) => onChange('custom', e.target.value)}
        />
      )}
      <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5 text-sm">
        <input type="radio" name="policy" checked={choice === 'none'} onChange={() => onChange('none', custom)} className="mt-0.5 h-5 w-5 shrink-0 accent-current" />
        <span>No policy for now</span>
      </label>
    </fieldset>
  );
}
