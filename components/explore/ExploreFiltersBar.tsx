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

const chipBase =
  'inline-flex min-h-10 shrink-0 items-center rounded border px-3.5 text-xs font-medium tracking-[0.02em] transition-colors';
const chipActive = `${chipBase} border-sign bg-sign text-bone`;
const chipIdle = `${chipBase} border-sign/15 bg-paper text-sign hover:border-sign/45 hover:bg-cinnamon`;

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
      className="sticky top-16 z-20 space-y-3.5 rounded border border-sign/15 bg-ivory/95 p-4 backdrop-blur-sm"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search cakes, flavours, or bakers</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-steel"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search cakes, flavours, or bakers"
            className="min-h-11 w-full rounded border border-sign/20 bg-paper py-2 pr-4 pl-10 text-[15px] text-sign placeholder:text-steel focus:border-sign focus:outline-none"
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

      <div className="flex flex-wrap items-center gap-2 border-t border-sign/10 pt-3" role="group" aria-label="Kochi neighbourhoods">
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
