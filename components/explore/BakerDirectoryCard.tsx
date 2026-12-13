'use client';

import Link from 'next/link';
import { Clock, MapPin, ShieldCheck, Star, Truck } from 'lucide-react';
import { formatInr } from '@/lib/format';
import type { MarketplaceShopSummary } from '@/lib/marketplace';
import { DietMark } from '@/components/ui/DietMark';
import { ProductVisual } from '@/components/ui/ProductVisual';

interface BakerDirectoryCardProps {
  shop: MarketplaceShopSummary;
}

/** Dish-first Kochi home baker card for `/explore`. */
export function BakerDirectoryCard({ shop }: BakerDirectoryCardProps) {
  const initials = shop.monogram || shop.name.slice(0, 2).toUpperCase();
  const deliveryLine = shop.hasDelivery
    ? `Pickup in ${shop.area} · Delivers to ${shop.deliveryZoneLabels.slice(0, 2).join(' & ')}`
    : `Pickup in ${shop.area}`;

  return (
    <article className="flex flex-col justify-between gap-5 rounded-[24px] border border-sign/15 bg-white p-5">
      <div className="space-y-4">
        {/* Header: identity, locality, availability & verification */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="font-heading flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-sign/15 bg-cinnamon text-base font-bold text-sign"
            >
              {initials}
            </span>
            <div className="min-w-0">
              <h2 className="font-heading truncate text-xl font-bold text-sign">{shop.name}</h2>
              <p className="mt-0.5 flex items-center gap-1 text-sm text-steel">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{shop.localityLabel}</span>
              </p>
            </div>
          </div>

          {shop.googleRating ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-mint px-2.5 py-1 font-mono text-xs font-semibold text-sign">
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {shop.googleRating.value.toFixed(1)}
            </span>
          ) : shop.startingPricePaise !== null ? (
            <span className="shrink-0 rounded-full bg-cinnamon px-3 py-1 font-mono text-xs font-semibold text-sign">
              From {formatInr(shop.startingPricePaise)}
            </span>
          ) : null}
        </div>

        <p className="line-clamp-2 text-sm leading-relaxed text-steel">{shop.tagline}</p>

        {/* Signals row: earliest slot, FSSAI, eggless */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${
              shop.openToday
                ? 'bg-mint text-sign'
                : shop.takingOrders
                  ? 'border border-sign/15 bg-paper text-sign'
                  : 'border border-sign/20 bg-white text-steel'
            }`}
          >
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {shop.earliestSlotLabel}
          </span>

          {shop.fssaiVerified && (
            <span className="inline-flex items-center gap-1 rounded-full border border-sign/15 bg-paper px-2.5 py-1 text-sign">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-olive" aria-hidden="true" />
              FSSAI
            </span>
          )}

          {shop.isEgglessKitchen ? (
            <span className="rounded-full bg-mint px-2.5 py-1 text-sign">100% Eggless</span>
          ) : shop.hasEgglessOptions ? (
            <span className="rounded-full border border-sign/15 bg-paper px-2.5 py-1 text-sign">Eggless options</span>
          ) : null}
        </div>

        {/* Dish-first top 3 preview grid */}
        {shop.featuredProducts.length > 0 && (
          <ul className="grid grid-cols-3 gap-2.5">
            {shop.featuredProducts.map((item) => (
              <li key={item.id} className="space-y-1.5">
                <div className="relative overflow-hidden rounded-xl border border-sign/10 bg-paper">
                  <ProductVisual
                    productId={item.id}
                    name={item.name}
                    shape={item.shape}
                    bg={item.bg}
                    image={item.image}
                    className="h-20 w-full"
                    withShadow={false}
                  />
                  <span className="absolute top-1.5 right-1.5">
                    <DietMark product={item} className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="truncate text-xs font-semibold text-sign">{item.name}</p>
                <p className="font-mono text-[11px] text-steel">
                  {item.pricePaise > 0 ? formatInr(item.pricePaise) : 'Custom quote'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer: delivery/pickup note + storefront CTAs */}
      <div className="space-y-3 border-t border-sign/10 pt-4">
        <p className="flex items-start gap-1.5 text-xs text-steel">
          <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{deliveryLine}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href={`/s/${shop.slug}/menu`} className="btn-main flex-1 px-4 text-sm">
            View menu
          </Link>
          {shop.hasCustomCakes && (
            <Link href={`/s/${shop.slug}/custom`} className="btn-quiet px-4 text-sm">
              Custom cake
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
