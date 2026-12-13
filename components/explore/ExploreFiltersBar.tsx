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

const chipBase = 'inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-colors';
const chipActive = `${chipBase} bg-sign text-white`;
const chipIdle = `${chipBase} border border-sign/20 bg-white text-sign hover:bg-mint`;

/** Sticky locality, occasion, dietary, and availability controls for `/explore`. */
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
      className="sticky top-2 z-20 space-y-3 rounded-[24px] border border-sign/15 bg-paper/95 p-4 backdrop-blur-sm"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search cakes, flavours, or bakers</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-steel"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search cakes, flavours, or bakers"
            className="min-h-11 w-full rounded-full border border-sign/20 bg-white py-2.5 pr-4 pl-10 text-base text-sign placeholder:text-steel"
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

      {/* Kochi locality pills */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Kochi neighbourhoods">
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

      {/* Occasion chips */}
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
