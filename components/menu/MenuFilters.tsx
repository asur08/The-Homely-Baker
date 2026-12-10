'use client';

import { useT } from '@/components/i18n/LanguageProvider';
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
 * Category tabs, occasion chips, and dietary/same-day quick filters for the /menu view.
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

  return (
    <div className="mb-6 space-y-3 border-b border-ink/10 pb-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Menu categories">
        <button
          type="button"
          aria-pressed={activeCategory === 'all'}
          onClick={() => onCategoryChange('all')}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            activeCategory === 'all'
              ? 'bg-ink text-cream'
              : 'border border-ink/15 bg-cream text-ink hover:bg-butter'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            aria-pressed={activeCategory === cat.id}
            onClick={() => onCategoryChange(cat.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeCategory === cat.id
                ? 'bg-ink text-cream'
                : 'border border-ink/15 bg-cream text-ink hover:bg-butter'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onOccasionChange('all')}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            activeOccasion === 'all'
              ? 'bg-primary text-ink'
              : 'border border-ink/15 bg-cream text-ink/75 hover:bg-butter/60'
          }`}
        >
          All occasions
        </button>
        {occasions.map((occ) => (
          <button
            key={occ.id}
            type="button"
            onClick={() => onOccasionChange(occ.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              activeOccasion === occ.id
                ? 'bg-primary text-ink'
                : 'border border-ink/15 bg-cream text-ink/75 hover:bg-butter/60'
            }`}
          >
            {occ.label}
          </button>
        ))}

        <span className="mx-1 hidden h-4 w-px bg-ink/15 sm:inline-block" />

        {quickChips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            aria-pressed={chip.active}
            onClick={chip.toggle}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              chip.active
                ? 'border-success bg-success/15 text-success-ink'
                : 'border-ink/15 bg-cream text-ink/80 hover:bg-butter/60'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
}
