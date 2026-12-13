'use client';

import Link from 'next/link';
import { ArrowLeft, ChefHat } from 'lucide-react';
import type { ShopConfig } from '@/lib/types';

interface KitchenHeaderProps {
  shop: ShopConfig;
  takingOrders: boolean;
  onToggleTakingOrders: () => void;
}

/**
 * Sticky 375px-friendly translucent kitchen header with shop name, navigation links,
 * and Taking orders switch.
 */
export function KitchenHeader({
  shop,
  takingOrders,
  onToggleTakingOrders,
}: KitchenHeaderProps) {
  return (
    <header className="glass-bar sticky top-0 z-30 border-b border-ink/12">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-tile)] border border-ink/15 bg-butter text-ink">
            <ChefHat className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-base font-bold leading-tight text-ink sm:text-lg">
              {shop.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3">
              <Link
                href={`/s/${shop.slug}`}
                className="hit-area inline-flex items-center gap-1 text-sm font-medium text-ink/75 hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to site
              </Link>
              <Link
                href={`/report?from=/s/${shop.slug}/kitchen`}
                className="hit-area inline-flex items-center text-sm font-medium text-ink/75 underline underline-offset-2 hover:text-ink"
              >
                Report a problem
              </Link>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {process.env.NEXT_PUBLIC_DATA_MODE === 'live' && (
            <a
              href="/logout"
              className="rounded-[var(--radius-button)] border border-ink/20 px-3 py-1.5 text-sm font-semibold text-ink hover:bg-butter"
            >
              Log out
            </a>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={takingOrders}
            aria-label="Taking orders"
            onClick={onToggleTakingOrders}
            className={`inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-button)] border px-3.5 text-sm font-semibold transition-colors ${
              takingOrders
                ? 'border-success/35 bg-success/12 text-success-ink'
                : 'border-accent/35 bg-accent/12 text-accent-ink'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${takingOrders ? 'bg-success' : 'bg-accent'}`}
              aria-hidden="true"
            />
            <span>{takingOrders ? 'Taking orders' : 'Paused'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
