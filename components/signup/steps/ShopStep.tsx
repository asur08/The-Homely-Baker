'use client';

import { fieldClass, labelClass } from '@/components/signup/SimpleProductFields';
import { normalizeSlug } from '@/lib/slug';
import type { ThemePresetName } from '@/lib/types';
import type { StepProps } from '@/components/signup/steps/types';

export type SlugStatus =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'free'; slug: string }
  | { kind: 'taken'; slug: string; message: string }
  | { kind: 'error' };

const THEMES: { id: ThemePresetName; label: string }[] = [
  { id: 'candy', label: 'Candy (bright)' },
  { id: 'heritage', label: 'Heritage (warm)' },
  { id: 'fresh', label: 'Fresh (light)' },
];

/** Screen 1: shop name, the link customers will use, and a colour style. */
export function ShopStep({ state, update, slugStatus }: StepProps & { slugStatus: SlugStatus }) {
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="su-name" className={labelClass}>Shop name</label>
        <input
          id="su-name"
          className={fieldClass}
          value={state.shopName}
          maxLength={60}
          onChange={(e) =>
            update({ shopName: e.target.value, ...(state.slugEdited ? {} : { slugText: normalizeSlug(e.target.value) }) })
          }
        />
      </div>
      <div>
        <label htmlFor="su-slug" className={labelClass}>Shop link</label>
        <input id="su-slug" className={fieldClass} value={state.slugText} maxLength={40} onChange={(e) => update({ slugText: e.target.value, slugEdited: true })} />
        <p className="mt-1 text-sm text-ink/80" aria-live="polite">
          {slugStatus.kind === 'checking' && 'Checking…'}
          {slugStatus.kind === 'free' && `/s/${slugStatus.slug} is free.`}
          {slugStatus.kind === 'taken' && slugStatus.message}
          {slugStatus.kind === 'error' && "We couldn't check the link. Try again in a moment."}
        </p>
      </div>
      <fieldset>
        <legend className={labelClass}>Colour style</legend>
        <div className="mt-1 flex flex-wrap gap-3">
          {THEMES.map((t) => (
            <label key={t.id} className="flex items-center gap-1.5 text-sm">
              <input type="radio" name="su-theme" checked={state.themePreset === t.id} onChange={() => update({ themePreset: t.id })} />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
