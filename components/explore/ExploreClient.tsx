'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Cake, Clock, Gift, Leaf, Sparkles } from 'lucide-react';
import { filterMarketplaceShops, type MarketplaceShopSummary } from '@/lib/marketplace';
import { BakerDirectoryCard } from '@/components/explore/BakerDirectoryCard';
import { ExploreFiltersBar } from '@/components/explore/ExploreFiltersBar';
import { warmCard } from '@/components/landing/Decor';

interface ExploreClientProps {
  shops: MarketplaceShopSummary[];
  initialLocality?: string;
  initialOccasion?: string;
  initialEggless?: boolean;
}

/** Interactive home-baker directory with pill collections, round filters and dish-first cards. */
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
      tint: 'bg-bk-butter',
      active: openTodayOnly,
      onClick: () => setOpenTodayOnly((v) => !v),
    },
    {
      label: 'Custom celebration cakes',
      icon: Cake,
      tint: 'bg-bk-rose-tint',
      active: customCakesOnly,
      onClick: () => setCustomCakesOnly((v) => !v),
    },
    {
      label: 'Eggless kitchens',
      icon: Leaf,
      tint: 'bg-bk-mint',
      active: egglessOnly,
      onClick: () => setEgglessOnly((v) => !v),
    },
    {
      label: 'Gift boxes',
      icon: Gift,
      tint: 'bg-bk-peach',
      active: occasion === 'gift-boxes',
      onClick: () => setOccasion((prev) => (prev === 'gift-boxes' ? 'all' : 'gift-boxes')),
    },
  ];

  return (
    <div className="space-y-8">
      <section aria-label="Curated collections" className="-mx-1 flex gap-3 overflow-x-auto px-1 pt-1 pb-3">
        {rails.map((rail) => {
          const Icon = rail.icon;
          return (
            <button
              key={rail.label}
              type="button"
              aria-pressed={rail.active}
              onClick={rail.onClick}
              className={`bk-chip inline-flex min-h-12 shrink-0 items-center gap-2.5 rounded-full py-1.5 pr-5 pl-1.5 text-[15px] font-bold ${
                rail.active
                  ? 'bg-bk-ink text-bk-sugar'
                  : 'bg-white text-bk-ink shadow-[0_10px_24px_-16px_rgba(59,34,24,0.5)] hover:bg-bk-blush'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${rail.tint} text-bk-ink`}
                aria-hidden="true"
              >
                <Icon className="h-4 w-4" />
              </span>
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

      <div className="flex items-center justify-between gap-4 text-[15px] text-bk-cocoa">
        <p>
          Showing <span className="font-extrabold text-bk-ink tabular-nums">{filtered.length}</span>{' '}
          {filtered.length === 1 ? 'home kitchen' : 'home kitchens'}
        </p>
        {(query || locality !== 'all' || occasion !== 'all' || egglessOnly || openTodayOnly || customCakesOnly) && (
          <button
            type="button"
            onClick={resetAll}
            className="bk-link min-h-11 font-bold text-bk-terra"
          >
            Clear all filters
          </button>
        )}
      </div>

      {filtered.length === 0 && shops.length === 0 ? (
        <div className={`space-y-4 text-bk-ink ${warmCard}`}>
          <div className="bk-soft flex items-center gap-3 font-bake text-2xl font-bold">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bk-butter" aria-hidden="true">
              <Sparkles className="h-5 w-5 text-bk-terra" />
            </span>
            <span>The first home bakers are joining</span>
          </div>
          <p className="max-w-xl text-[16px] leading-[1.7] text-bk-cocoa">
            Kitchens show here once their FSSAI number is checked. Bake from home? List your kitchen and be one of the
            first ones customers find here.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href="/signup" className="btn-main">
              List your kitchen
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className={`space-y-4 text-bk-ink ${warmCard}`}>
          <div className="bk-soft flex items-center gap-3 font-bake text-2xl font-bold">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bk-butter" aria-hidden="true">
              <Sparkles className="h-5 w-5 text-bk-terra" />
            </span>
            <span>No kitchens match these filters yet</span>
          </div>
          <p className="max-w-xl text-[16px] leading-[1.7] text-bk-cocoa">
            Try clearing a neighbourhood or occasion filter to see more home bakers taking pre-orders.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button type="button" onClick={resetAll} className="btn-main">
              Reset filters
            </button>
            <Link href="/signup" className="btn-quiet">
              List your kitchen
            </Link>
          </div>
        </div>
      ) : (
        <div className="bk-stagger grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((shop) => (
            <BakerDirectoryCard key={shop.id} shop={shop} />
          ))}
        </div>
      )}
    </div>
  );
}
