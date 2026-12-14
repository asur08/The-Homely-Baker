'use client';

import { Search } from 'lucide-react';
import { CURATED_OCCASIONS, KOCHI_LOCALITIES } from '@/lib/marketplace';

interface ExploreFiltersBarProps {
  query: string;
  locality: string;
  occasion: string;
  egglessOnly: boolean;
  openTodayOnly: boolean;
  customCakesOnly: boolean;
  onQueryChange: (v: string) => void;
  onLocalityChange: (v: string) => void;
  onOccasionChange: (v: string) => void;
  onToggleEggless: () => void;
  onToggleOpenToday: () => void;
  onToggleCustomCakes: () => void;
}

const chipBase = 'bk-chip inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[14px] font-bold';
const chipActive = `${chipBase} bg-bk-ink text-bk-sugar`;
const chipIdle = `${chipBase} bg-bk-cream text-bk-ink hover:bg-bk-blush`;

/** Sticky round filter card for `/explore`: search, availability, neighbourhood and occasion pills. */
export function ExploreFiltersBar({
  query,
  locality,
  occasion,
  egglessOnly,
  openTodayOnly,
  customCakesOnly,
  onQueryChange,
  onLocalityChange,
  onOccasionChange,
  onToggleEggless,
  onToggleOpenToday,
  onToggleCustomCakes,
}: ExploreFiltersBarProps) {
  return (
    <section
      aria-label="Filter Kochi home bakers"
      className="sticky top-[72px] z-20 space-y-4 rounded-[32px] bg-white/95 p-4 shadow-[0_22px_44px_-26px_rgba(59,34,24,0.45)] backdrop-blur-sm sm:p-5"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search cakes, flavours, or bakers</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-bk-cocoa"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search cakes, flavours, or bakers"
            className="min-h-12 w-full rounded-full py-2 pr-4 pl-11 text-[16px] text-bk-ink placeholder:text-bk-umber"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={openTodayOnly}
            onClick={onToggleOpenToday}
            className={openTodayOnly ? chipActive : chipIdle}
          >
            Open today
          </button>
          <button
            type="button"
            aria-pressed={egglessOnly}
            onClick={onToggleEggless}
            className={egglessOnly ? chipActive : chipIdle}
          >
            Eggless bakes
          </button>
          <button
            type="button"
            aria-pressed={customCakesOnly}
            onClick={onToggleCustomCakes}
            className={customCakesOnly ? chipActive : chipIdle}
          >
            Custom cakes
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t-2 border-dashed border-bk-blush pt-4" role="group" aria-label="Kochi neighbourhoods">
        <button
          type="button"
          aria-pressed={locality === 'all'}
          onClick={() => onLocalityChange('all')}
          className={locality === 'all' ? chipActive : chipIdle}
        >
          All Kochi
        </button>
        {KOCHI_LOCALITIES.map((loc) => (
          <button
            key={loc.id}
            type="button"
            aria-pressed={locality === loc.id}
            onClick={() => onLocalityChange(loc.id)}
            className={locality === loc.id ? chipActive : chipIdle}
          >
            {loc.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Occasions">
        <button
          type="button"
          aria-pressed={occasion === 'all'}
          onClick={() => onOccasionChange('all')}
          className={occasion === 'all' ? chipActive : chipIdle}
        >
          All occasions
        </button>
        {CURATED_OCCASIONS.map((occ) => (
          <button
            key={occ.id}
            type="button"
            aria-pressed={occasion === occ.id}
            onClick={() => onOccasionChange(occ.id)}
            className={occasion === occ.id ? chipActive : chipIdle}
          >
            {occ.label}
          </button>
        ))}
      </div>
    </section>
  );
}
