'use client';

import { useT } from '@/components/i18n/LanguageProvider';
import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { CategoryDef, OccasionDef } from '@/lib/types';

interface MenuFiltersProps {
  categories: CategoryDef[];
  occasions: OccasionDef[];
  activeCategory: string;
  activeOccasion: string;
  egglessOnly: boolean;
  vegOnly: boolean;
  sameDayOnly: boolean;
  onCategoryChange: (categoryId: string) => void;
  onOccasionChange: (occasionId: string) => void;
  onToggleEggless: () => void;
  onToggleVeg: () => void;
  onToggleSameDay: () => void;
}

/**
 * One sideways row of categories, with diet, same-day and occasion filters behind a Filter button.
 */
export function MenuFilters({
  categories,
  occasions,
  activeCategory,
  activeOccasion,
  egglessOnly,
  vegOnly,
  sameDayOnly,
  onCategoryChange,
  onOccasionChange,
  onToggleEggless,
  onToggleVeg,
  onToggleSameDay,
}: MenuFiltersProps) {
  const t = useT();
  const quickChips = [
    { label: t('eggless'), active: egglessOnly, toggle: onToggleEggless },
    { label: t('veg'), active: vegOnly, toggle: onToggleVeg },
    { label: t('sameDay'), active: sameDayOnly, toggle: onToggleSameDay },
  ];

  const [open, setOpen] = useState(false);
  const activeCount = quickChips.filter((c) => c.active).length + (activeOccasion === 'all' ? 0 : 1);
  const chip = (on: boolean) =>
    `inline-flex min-h-11 shrink-0 items-center rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:min-h-9 ${
      on ? 'bg-ink text-cream' : 'border border-ink/15 bg-cream text-ink hover:bg-butter'
    }`;
  const smallChip = (on: boolean) =>
    `inline-flex min-h-11 items-center rounded-full border px-3 py-1 text-xs font-semibold transition-colors sm:min-h-9 ${
      on ? 'border-ink bg-ink text-cream' : 'border-ink/15 bg-cream text-ink/80 hover:bg-butter/60'
    }`;

  return (
    <div className="mb-6 border-b border-ink/10 pb-4">
      <div className="flex items-center gap-2">
        <div
          className="-my-1 flex min-w-0 flex-1 gap-2 overflow-x-auto py-1 [scrollbar-width:none]"
          role="group"
          aria-label="Menu categories"
        >
          <button type="button" aria-pressed={activeCategory === 'all'} onClick={() => onCategoryChange('all')} className={chip(activeCategory === 'all')}>
            {t('all')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={activeCategory === cat.id}
              onClick={() => onCategoryChange(cat.id)}
              className={chip(activeCategory === cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="menu-filter-panel"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-ink/20 bg-cream px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-butter sm:min-h-9"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          {t('filter')}
          {activeCount > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] text-cream">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      {open && (
        <div id="menu-filter-panel" className="mt-3 space-y-3 rounded-[var(--radius-tile)] border border-ink/10 bg-butter/30 p-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Diet and timing">
            {quickChips.map((c) => (
              <button key={c.label} type="button" aria-pressed={c.active} onClick={c.toggle} className={smallChip(c.active)}>
                {c.label}
              </button>
            ))}
          </div>
          {occasions.length > 0 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Occasions">
              <button type="button" aria-pressed={activeOccasion === 'all'} onClick={() => onOccasionChange('all')} className={smallChip(activeOccasion === 'all')}>
                {t('allOccasions')}
              </button>
              {occasions.map((occ) => (
                <button
                  key={occ.id}
                  type="button"
                  aria-pressed={activeOccasion === occ.id}
                  onClick={() => onOccasionChange(occ.id)}
                  className={smallChip(activeOccasion === occ.id)}
                >
                  {occ.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
