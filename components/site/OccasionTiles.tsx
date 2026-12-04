import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { ShopConfig, ShopCopy } from '@/lib/types';

interface OccasionTilesProps {
  shop: ShopConfig;
  copy: ShopCopy;
}

/**
 * Config-driven occasion quick-filter tiles linking straight to `/s/[slug]/menu?occasion=<id>`.
 */
export function OccasionTiles({ shop, copy }: OccasionTilesProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {copy.occasionsHeading}
        </h2>
        <Link
          href={`/s/${shop.slug}/menu`}
          className="text-sm font-semibold text-accent transition-opacity hover:opacity-80"
        >
          View full menu →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {shop.occasions.map((occasion, index) => (
          <Link
            key={occasion.id}
            href={`/s/${shop.slug}/menu?occasion=${occasion.id}`}
            className="group flex flex-col justify-between rounded-[var(--radius-tile)] border border-ink/10 bg-butter/40 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:bg-primary/45"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-cream text-xs font-bold text-ink">
                0{index + 1}
              </span>
              <ArrowUpRight className="h-4 w-4 text-ink/50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
            </div>

            <div className="mt-5">
              <h3 className="font-heading text-base font-semibold text-ink">
                {occasion.label}
              </h3>
              {occasion.description && (
                <p className="mt-1 text-xs leading-relaxed text-ink/70">
                  {occasion.description}
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
