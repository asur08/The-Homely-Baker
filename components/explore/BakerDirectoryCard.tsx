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

/** Dish-first, round home-baker card for `/explore`. */
export function BakerDirectoryCard({ shop }: BakerDirectoryCardProps) {
  const initials = shop.monogram || shop.name.slice(0, 2).toUpperCase();
  const deliveryLine = shop.hasDelivery
    ? `Pickup in ${shop.area} · Delivers to ${shop.deliveryZoneLabels.slice(0, 2).join(' & ')}`
    : `Pickup in ${shop.area}`;

  return (
    <article className="bk-rise bk-card flex flex-col justify-between gap-5 rounded-[32px] bg-white p-6 shadow-[0_22px_44px_-26px_rgba(59,34,24,0.45)]">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="bk-soft flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-bk-rose-tint font-bake text-lg font-bold text-bk-rose-ink"
            >
              {initials}
            </span>
            <div className="min-w-0">
              <h2 className="bk-soft truncate font-bake text-2xl leading-tight font-bold text-bk-ink">{shop.name}</h2>
              <p className="mt-0.5 flex items-center gap-1 text-[13px] text-bk-cocoa">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-bk-terra" aria-hidden="true" />
                <span className="truncate">{shop.localityLabel}</span>
              </p>
            </div>
          </div>

          {shop.googleRating ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-bk-butter px-3 py-1 text-[13px] font-extrabold text-bk-honey-ink tabular-nums">
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {shop.googleRating.value.toFixed(1)}
            </span>
          ) : shop.startingPricePaise !== null ? (
            <span className="shrink-0 rounded-full bg-bk-butter px-3 py-1 text-[13px] font-extrabold text-bk-honey-ink tabular-nums">
              From {formatInr(shop.startingPricePaise)}
            </span>
          ) : null}
        </div>

        <p className="line-clamp-2 text-[15px] leading-[1.6] text-bk-cocoa">{shop.tagline}</p>

        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-bold">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${
              shop.openToday
                ? 'bg-bk-mint text-bk-mint-ink'
                : shop.takingOrders
                  ? 'bg-bk-cream text-bk-ink'
                  : 'bg-bk-cream text-bk-umber'
            }`}
          >
            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
            {shop.earliestSlotLabel}
          </span>

          {shop.fssaiVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-bk-cream px-3 py-1 text-bk-ink">
              <ShieldCheck className="h-3 w-3 shrink-0 text-bk-mint-ink" aria-hidden="true" />
              FSSAI
            </span>
          )}

          {shop.isEgglessKitchen ? (
            <span className="rounded-full bg-bk-mint px-3 py-1 text-bk-mint-ink">100% Eggless</span>
          ) : shop.hasEgglessOptions ? (
            <span className="rounded-full bg-bk-cream px-3 py-1 text-bk-ink">Eggless options</span>
          ) : null}
        </div>

        {shop.featuredProducts.length > 0 && (
          <ul className="grid grid-cols-3 gap-2.5 pt-1">
            {shop.featuredProducts.map((item) => (
              <li key={item.id} className="space-y-1.5">
                <div className="relative overflow-hidden rounded-[20px] bg-bk-cream">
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
                <p className="truncate text-[13px] font-bold text-bk-ink">{item.name}</p>
                <p className="text-[12.5px] text-bk-cocoa tabular-nums">
                  {item.pricePaise > 0 ? formatInr(item.pricePaise) : 'Custom quote'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3 border-t-2 border-dashed border-bk-blush pt-4">
        <p className="flex items-start gap-1.5 text-[13px] text-bk-cocoa">
          <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-bk-terra" aria-hidden="true" />
          <span>{deliveryLine}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href={`/s/${shop.slug}/menu`} className="btn-main bk-small flex-1">
            View menu
          </Link>
          {shop.hasCustomCakes && (
            <Link href={`/s/${shop.slug}/custom`} className="btn-quiet bk-small">
              Custom cake
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
