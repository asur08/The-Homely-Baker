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

/** Dish-first editorial Kochi home baker card for `/explore`. */
export function BakerDirectoryCard({ shop }: BakerDirectoryCardProps) {
  const initials = shop.monogram || shop.name.slice(0, 2).toUpperCase();
  const deliveryLine = shop.hasDelivery
    ? `Pickup in ${shop.area} · Delivers to ${shop.deliveryZoneLabels.slice(0, 2).join(' & ')}`
    : `Pickup in ${shop.area}`;

  return (
    <article className="atelier-card-hover flex flex-col justify-between gap-5 rounded border border-sign/15 bg-ivory p-5 hover:border-sign/40">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="font-heading flex h-11 w-11 shrink-0 items-center justify-center rounded border border-brass/40 bg-espresso text-base font-semibold text-bone"
            >
              {initials}
            </span>
            <div className="min-w-0">
              <h2 className="font-heading truncate text-2xl leading-tight font-semibold text-sign">{shop.name}</h2>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-steel">
                <MapPin className="h-3 w-3 shrink-0 text-brass" aria-hidden="true" />
                <span className="truncate">{shop.localityLabel}</span>
              </p>
            </div>
          </div>

          {shop.googleRating ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded border border-sign/15 bg-paper px-2.5 py-1 font-mono text-xs font-medium text-sign tabular-nums">
              <Star className="h-3 w-3 fill-current text-brass" aria-hidden="true" />
              {shop.googleRating.value.toFixed(1)}
            </span>
          ) : shop.startingPricePaise !== null ? (
            <span className="shrink-0 rounded border border-sign/15 bg-paper px-2.5 py-1 font-mono text-xs font-medium text-sign tabular-nums">
              From {formatInr(shop.startingPricePaise)}
            </span>
          ) : null}
        </div>

        <p className="line-clamp-2 text-[14px] leading-relaxed text-steel">{shop.tagline}</p>

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
          <span
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 ${
              shop.openToday
                ? 'border-olive/30 bg-olive/10 text-olive'
                : shop.takingOrders
                  ? 'border-sign/15 bg-paper text-sign'
                  : 'border-sign/15 bg-paper text-steel'
            }`}
          >
            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
            {shop.earliestSlotLabel}
          </span>

          {shop.fssaiVerified && (
            <span className="inline-flex items-center gap-1 rounded border border-sign/15 bg-paper px-2 py-1 text-sign">
              <ShieldCheck className="h-3 w-3 shrink-0 text-olive" aria-hidden="true" />
              FSSAI
            </span>
          )}

          {shop.isEgglessKitchen ? (
            <span className="rounded border border-olive/30 bg-olive/10 px-2 py-1 text-olive">100% Eggless</span>
          ) : shop.hasEgglessOptions ? (
            <span className="rounded border border-sign/15 bg-paper px-2 py-1 text-sign">Eggless options</span>
          ) : null}
        </div>

        {shop.featuredProducts.length > 0 && (
          <ul className="grid grid-cols-3 gap-2.5 pt-1">
            {shop.featuredProducts.map((item) => (
              <li key={item.id} className="space-y-1.5">
                <div className="relative overflow-hidden rounded border border-sign/12 bg-paper">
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
                <p className="truncate text-xs font-medium text-sign">{item.name}</p>
                <p className="font-mono text-[11px] text-steel tabular-nums">
                  {item.pricePaise > 0 ? formatInr(item.pricePaise) : 'Custom quote'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3 border-t border-sign/12 pt-4">
        <p className="flex items-start gap-1.5 text-xs text-steel">
          <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
          <span>{deliveryLine}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href={`/s/${shop.slug}/menu`} className="btn-main min-h-10 flex-1 px-4 text-xs">
            View menu
          </Link>
          {shop.hasCustomCakes && (
            <Link href={`/s/${shop.slug}/custom`} className="btn-quiet min-h-10 px-4 text-xs">
              Custom cake
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
