import type { ShopMotion } from '@/lib/types';

const CHOICES: { value: ShopMotion; title: string; text: string }[] = [
  { value: 'lively', title: 'Lively', text: 'Your name rises in, photos slide across and sections glide up as people scroll.' },
  { value: 'calm', title: 'Calm', text: 'The same page, standing still. Nothing slides, rises or counts.' },
];

/** Kitchen Settings: how much the shop page moves. Visitors who ask their phone for less motion always get Calm. */
export function MotionPicker({ value, onChange }: { value: ShopMotion; onChange: (value: ShopMotion) => void }) {
  return (
    <fieldset className="space-y-2" data-testid="motion-picker">
      <legend className="text-sm font-medium">Page movement</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {CHOICES.map((choice) => (
          <label
            key={choice.value}
            className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-sm ${
              value === choice.value ? 'border-ink bg-butter' : 'border-ink/15'
            }`}
          >
            <input
              type="radio"
              name="settings-motion"
              value={choice.value}
              className="mt-0.5 h-5 w-5 accent-current"
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
            />
            <span>
              <span className="block font-medium">{choice.title}</span>
              <span className="block text-ink/70">{choice.text}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
