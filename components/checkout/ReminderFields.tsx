'use client';

import { OccasionReminderSchema } from '@/lib/schemas';
import type { OccasionReminder } from '@/lib/types';

/** What the customer has typed so far for "Remind me next year". */
export interface ReminderDraft {
  enabled: boolean;
  kind: OccasionReminder['kind'];
  personName: string;
  date: string;
  consent: boolean;
}

export const EMPTY_REMINDER: ReminderDraft = { enabled: false, kind: 'birthday', personName: '', date: '', consent: false };

/** The reminder to send with the order, or undefined when the box is not ticked. */
export function reminderFromDraft(draft: ReminderDraft): OccasionReminder | undefined {
  if (!draft.enabled) return undefined;
  const parsed = OccasionReminderSchema.safeParse({ ...draft, personName: draft.personName.trim() });
  return parsed.success ? parsed.data : undefined;
}

/** First problem with a ticked reminder, or null when it is fine (or not ticked). */
export function reminderError(draft: ReminderDraft): string | null {
  if (!draft.enabled) return null;
  const parsed = OccasionReminderSchema.safeParse({ ...draft, personName: draft.personName.trim() });
  return parsed.success ? null : (parsed.error.issues[0]?.message ?? 'Check the reminder details');
}

interface ReminderFieldsProps {
  shopName: string;
  value: ReminderDraft;
  /** Filled in as the date when the box is first ticked (usually the cake's day). */
  suggestedDate?: string;
  error?: string | null;
  onChange: (next: ReminderDraft) => void;
}

const field =
  'w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none';

/** Optional checkout question: "Is this for a birthday or anniversary? Remind me next year." */
export function ReminderFields({ shopName, value, suggestedDate, error, onChange }: ReminderFieldsProps) {
  const set = (patch: Partial<ReminderDraft>) => onChange({ ...value, ...patch });

  return (
    <fieldset className="space-y-3 rounded-[var(--radius-tile)] border border-ink/15 bg-butter/40 p-3">
      <legend className="sr-only">Birthday or anniversary reminder</legend>
      <label className="flex items-start gap-2 text-xs font-semibold text-ink">
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={(e) =>
            set({ enabled: e.target.checked, date: value.date || (e.target.checked ? (suggestedDate ?? '') : '') })
          }
          className="mt-0.5 h-4 w-4 accent-current"
        />
        <span>
          Is this for a birthday or anniversary? Remind me next year
          <span className="block text-[11px] font-normal text-ink/70">Optional</span>
        </span>
      </label>

      {value.enabled && (
        <div className="space-y-3">
          <div className="flex gap-2" role="radiogroup" aria-label="Which occasion">
            {(['birthday', 'anniversary'] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                role="radio"
                aria-checked={value.kind === kind}
                onClick={() => set({ kind })}
                className={`flex-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  value.kind === kind ? 'border-ink bg-ink text-cream' : 'border-ink/20 bg-cream text-ink'
                }`}
              >
                {kind === 'birthday' ? 'Birthday' : 'Anniversary'}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="reminder-name" className="block text-xs font-semibold text-ink">
                {value.kind === 'birthday' ? 'Whose birthday?' : 'Whose anniversary?'}
              </label>
              <input
                id="reminder-name"
                type="text"
                maxLength={60}
                value={value.personName}
                onChange={(e) => set({ personName: e.target.value })}
                placeholder={value.kind === 'birthday' ? 'e.g. Diya' : 'e.g. Anu & Joseph'}
                className={field}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="reminder-date" className="block text-xs font-semibold text-ink">
                Date
              </label>
              <input
                id="reminder-date"
                type="date"
                value={value.date}
                onChange={(e) => set({ date: e.target.value })}
                className={field}
              />
            </div>
          </div>
          <label className="flex items-start gap-2 text-[11px] text-ink/80">
            <input
              type="checkbox"
              checked={value.consent}
              onChange={(e) => set({ consent: e.target.checked })}
              className="mt-0.5 h-4 w-4"
            />
            <span>Yes, {shopName} may send me one WhatsApp message about it next year.</span>
          </label>
          {error && <p role="alert" className="text-xs font-medium text-accent">{error}</p>}
        </div>
      )}
    </fieldset>
  );
}
