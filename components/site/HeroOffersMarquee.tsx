'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Flame, Gift, Sparkles, Tag } from 'lucide-react';
import { filterHeroActiveOffers } from '@/lib/google-reviews';
import { getOrderRepository } from '@/lib/repo';
import type { OfferBadgeType, ShopConfig, ShopOffer } from '@/lib/types';
import { TransitionLink } from '@/components/site/PageTransition';

interface HeroOffersMarqueeProps {
  shop: ShopConfig;
}

const BADGE_CONFIG: Record<OfferBadgeType, { label: string; Icon: typeof Flame }> = {
  'fresh-batch': { label: 'Fresh batch', Icon: Flame },
  limited: { label: 'Limited', Icon: Sparkles },
  combo: { label: 'Combo', Icon: Gift },
  festive: { label: 'Festive', Icon: Sparkles },
  promo: { label: 'Offer', Icon: Tag },
};

/**
 * Editorial scrolling marquee ribbon at the top of Hero backed live by admin-created shop offers.
 */
export function HeroOffersMarquee({ shop }: HeroOffersMarqueeProps) {
  const [offers, setOffers] = useState<ShopOffer[]>(() =>
    (shop.defaultOffers ?? []).map((seed) => ({
      ...seed,
      shopSlug: shop.slug,
      createdAt: '',
    })),
  );

  useEffect(() => {
    let active = true;
    const repo = getOrderRepository();
    const sync = () => {
      repo
        .listOffers(shop.slug)
        .then((items) => {
          if (active) setOffers(items);
        })
        .catch(() => {});
    };
    sync();
    const unsubscribe = repo.subscribe(shop.slug, sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [shop.slug]);

  const visibleOffers = filterHeroActiveOffers(offers);
  if (visibleOffers.length === 0) return null;

  // Four copies: the track scrolls by half its width, so it must hold an even number of copies to loop seamlessly.
  const track = [...visibleOffers, ...visibleOffers, ...visibleOffers, ...visibleOffers];

  const renderPill = (offer: ShopOffer, key: string) => {
    const badge = BADGE_CONFIG[offer.badge];
    const BadgeIcon = badge.Icon;
    const cleanPath = offer.targetPath.replace(/^\/+/, '');
    return (
      <TransitionLink
        key={key}
        href={`/s/${shop.slug}/${cleanPath}`}
        className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-cream/20 bg-cream/10 px-3.5 py-1 text-xs font-medium text-cream transition-colors hover:bg-primary hover:text-ink"
      >
        <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold tracking-wide text-ink uppercase">
          <BadgeIcon className="h-2.5 w-2.5" />
          {badge.label}
        </span>
        <span className="whitespace-nowrap font-semibold">{offer.title}</span>
        {offer.promoCode && (
          <span className="rounded border border-cream/30 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase group-hover:border-ink/30">
            {offer.promoCode}
          </span>
        )}
        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-primary group-hover:text-ink">
          {offer.ctaLabel}
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </span>
      </TransitionLink>
    );
  };

  return (
    <div
      data-testid="hero-offers-marquee"
      aria-label="Current shop offers"
      onTouchStart={() => {}}
      className="marquee-pause relative mb-6 w-full overflow-hidden border-y border-ink/15 bg-ink py-2 text-cream sm:mb-8"
    >
      {/* Slow CSS marquee that pauses on hover, touch, or keyboard focus; static scrollable strip for reduced motion */}
      <div className="flex w-max items-center gap-3 px-4 animate-marquee-slow motion-reduce:w-full motion-reduce:animate-none motion-reduce:overflow-x-auto">
        {track.map((offer, idx) => renderPill(offer, `${offer.id}-${idx}`))}
      </div>
    </div>
  );
}
