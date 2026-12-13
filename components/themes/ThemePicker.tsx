'use client';

import { useState, type CSSProperties } from 'react';
import { motionStyle } from '@/lib/motion';
import { THEME_DESIGNS, THEME_IDS } from '@/lib/themes';
import type { ThemePresetName } from '@/lib/types';
import { ThemeSample } from '@/components/themes/ThemeSample';

const MOOD_LABEL = { formal: 'Formal', 'semi-formal': 'Semi-formal', playful: 'Playful' } as const;

/**
 * Seven distinct Theme Archetypes as radio cards, each with a live miniature storefront preview.
 * Used in sign-up and Settings.
 */
export function ThemePicker({
  value,
  onChange,
  name = 'theme',
}: {
  value: ThemePresetName;
  onChange: (id: ThemePresetName) => void;
  name?: string;
}) {
  const [picked, setPicked] = useState<ThemePresetName | null>(null);
  return (
    <fieldset className="@container">
      <legend className="sr-only">Shop design</legend>
      <div className="grid gap-3 @md:grid-cols-2 @3xl:grid-cols-3">
        {THEME_IDS.map((id) => {
          const design = THEME_DESIGNS[id];
          const checked = value === id;
          return (
            <label
              key={id}
              style={motionStyle(design.mood) as CSSProperties}
              className={`block cursor-pointer overflow-hidden rounded border transition-colors focus-within:ring-2 focus-within:ring-ink/40 ${
                checked ? 'border-ink ring-1 ring-ink' : 'border-ink/15 hover:border-ink/40'
              } ${picked === id ? 'motion-pop-soft' : ''}`}
            >
              <input
                type="radio"
                name={name}
                value={id}
                checked={checked}
                onChange={() => {
                  setPicked(id);
                  onChange(id);
                }}
                className="sr-only"
                aria-label={`${design.name}, ${MOOD_LABEL[design.mood]}`}
              />
              <ThemeSample design={design} compact />
              <span className="flex items-baseline justify-between gap-2 border-t border-ink/12 bg-white px-3 py-2">
                <span className="text-sm font-semibold text-ink">{design.name}</span>
                <span className="font-mono text-[11px] text-ink/70">{MOOD_LABEL[design.mood]}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
