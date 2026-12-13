'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Cake, Clock, Gift, Leaf, Sparkles } from 'lucide-react';
import { filterMarketplaceShops, type MarketplaceShopSummary } from '@/lib/marketplace';
import { BakerDirectoryCard } from '@/components/explore/BakerDirectoryCard';
import { ExploreFiltersBar } from '@/components/explore/ExploreFiltersBar';

interface ExploreClientProps {
  shops: MarketplaceShopSummary[];
  initialLocality?: string;
  initialOccasion?: string;
  initialEggless?: boolean;
}

/** Interactive Kochi baker discovery directory with curated rails, sticky filters, and dish-first cards. */
export function ExploreClient({
  shops,
  initialLocality = 'all',
  initialOccasion = 'all',
  initialEggless = false,
}: ExploreClientProps) {
  const [query, setQuery] = useState('');
  const [locality, setLocality] = useState(initialLocality);
  const [occasion, setOccasion] = useState(initialOccasion);
  const [egglessOnly, setEgglessOnly] = useState(initialEggless);
  const [openTodayOnly, setOpenTodayOnly] = useState(false);
  const [customCakesOnly, setCustomCakesOnly] = useState(false);

  const filtered = useMemo(
    () =>
      filterMarketplaceShops(shops, {
        query,
        locality,
        occasion,
        egglessOnly,
        openTodayOnly,
        customCakesOnly,
      }),
    [shops, query, locality, occasion, egglessOnly, openTodayOnly, customCakesOnly],
  );

  function resetAll() {
    setQuery('');
    setLocality('all');
    setOccasion('all');
    setEgglessOnly(false);
    setOpenTodayOnly(false);
    setCustomCakesOnly(false);
  }

  const rails = [
    {
      label: 'Same-day slots',
      icon: Clock,
      active: openTodayOnly,
      onClick: () => setOpenTodayOnly((v) => !v),
    },
    {
      label: 'Custom celebration cakes',
      icon: Cake,
      active: customCakesOnly,
      onClick: () => setCustomCakesOnly((v) => !v),
    },
    {
      label: 'Eggless kitchens',
      icon: Leaf,
      active: egglessOnly,
      onClick: () => setEgglessOnly((v) => !v),
    },
    {
      label: 'Gift boxes',
      icon: Gift,
      active: occasion === 'gift-boxes',
      onClick: () => setOccasion((prev) => (prev === 'gift-boxes' ? 'all' : 'gift-boxes')),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Curated horizontal discovery rails */}
      <section aria-label="Curated collections" className="flex gap-3 overflow-x-auto pb-1">
        {rails.map((rail) => {
          const Icon = rail.icon;
          return (
            <button
              key={rail.label}
              type="button"
              aria-pressed={rail.active}
              onClick={rail.onClick}
              className={`inline-flex min-h-12 shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                rail.active
                  ? 'border-sign bg-cinnamon text-sign'
                  : 'border-sign/15 bg-white text-sign hover:bg-mint'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{rail.label}</span>
            </button>
          );
        })}
      </section>

      <ExploreFiltersBar
        query={query}
        locality={locality}
        occasion={occasion}
        egglessOnly={egglessOnly}
        openTodayOnly={openTodayOnly}
        customCakesOnly={customCakesOnly}
        onQueryChange={setQuery}
        onLocalityChange={setLocality}
        onOccasionChange={setOccasion}
        onToggleEggless={() => setEgglessOnly((v) => !v)}
        onToggleOpenToday={() => setOpenTodayOnly((v) => !v)}
        onToggleCustomCakes={() => setCustomCakesOnly((v) => !v)}
      />

      <div className="flex items-center justify-between gap-4 text-sm text-steel">
        <p>
          Showing <span className="font-semibold text-sign">{filtered.length}</span>{' '}
          {filtered.length === 1 ? 'home kitchen' : 'home kitchens'}
        </p>
        {(query || locality !== 'all' || occasion !== 'all' || egglessOnly || openTodayOnly || customCakesOnly) && (
          <button type="button" onClick={resetAll} className="min-h-11 font-semibold text-sign underline underline-offset-2">
            Clear all filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="sticker space-y-4 rounded-[24px] bg-cinnamon p-8 text-sign">
          <div className="flex items-center gap-2 font-heading text-2xl font-bold">
            <Sparkles className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>No kitchens match these filters yet</span>
          </div>
          <p className="max-w-xl text-base">
            Try clearing a neighbourhood or occasion filter to see more Kochi home bakers taking pre-orders.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={resetAll} className="btn-main">
              Reset filters
            </button>
            <Link href="/signup" className="btn-quiet">
              List your kitchen
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((shop) => (
            <BakerDirectoryCard key={shop.id} shop={shop} />
          ))}
        </div>
      )}
    </div>
  );
}
