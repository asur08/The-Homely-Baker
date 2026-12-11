'use client';

import { useState, type CSSProperties } from 'react';
import { motionStyle } from '@/lib/motion';
import { THEME_DESIGNS, THEME_IDS } from '@/lib/themes';
import type { ThemePresetName } from '@/lib/types';
import { ThemeSample } from '@/components/themes/ThemeSample';

const MOOD_LABEL = { formal: 'Formal', 'semi-formal': 'Semi-formal', playful: 'Playful' } as const;

/**
 * Ten designs as radio cards, each with a small live sample. Used in sign-up and Settings.
 * Picking a card gives it a small bounce in that design's own motion feel (calm to playful).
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
              className={`block cursor-pointer overflow-hidden rounded-2xl border-2 transition-colors focus-within:ring-2 focus-within:ring-ink/40 ${
                checked ? 'border-ink' : 'border-ink/10 hover:border-ink/30'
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
              <span className="flex items-baseline justify-between gap-2 border-t border-ink/10 bg-white px-3 py-2">
                <span className="text-sm font-semibold">{design.name}</span>
                <span className="text-xs text-ink/75">{MOOD_LABEL[design.mood]}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
