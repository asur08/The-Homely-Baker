'use client';

import Link from 'next/link';
import { ArrowLeft, ChefHat } from 'lucide-react';
import type { ShopConfig } from '@/lib/types';
import { LogoutButton } from '@/components/kitchen/LogoutButton';

interface KitchenHeaderProps {
  shop: ShopConfig;
  takingOrders: boolean;
  onToggleTakingOrders: () => void;
  /** Live mode: the baker is signed in. */
  canLogOut?: boolean;
}

/**
 * Sticky 375px-friendly kitchen header with shop name, Back to site link, and Taking orders switch.
 */
export function KitchenHeader({ shop, takingOrders, onToggleTakingOrders, canLogOut = false }: KitchenHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-ink">
            <ChefHat className="h-4 w-4" />
          </span>
          <div>
            <h1 className="font-display text-base font-bold leading-tight text-ink sm:text-lg">
              {shop.name}
            </h1>
            <Link
              href={`/s/${shop.slug}`}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-ink/70 hover:text-ink"
            >
              <ArrowLeft className="h-3 w-3" />
              Back to site
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2">
        {canLogOut && <LogoutButton />}
        <button
          type="button"
          role="switch"
          aria-checked={takingOrders}
          aria-label="Taking orders"
          onClick={onToggleTakingOrders}
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
            takingOrders
              ? 'border-success/30 bg-success/15 text-success'
              : 'border-accent/35 bg-accent/15 text-accent'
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
