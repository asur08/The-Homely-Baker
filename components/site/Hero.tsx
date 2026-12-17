'use client';

import { useRef } from 'react';
import { ArrowRight, Clock } from 'lucide-react';
import { EASE_REVEAL, ensureGsapRegistered, gsap, useGSAP } from '@/lib/anim/gsap';
import { usePrefersReducedMotion } from '@/lib/anim/reduced-motion';
import { formatInr, formatTime12h } from '@/lib/format';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import { TransitionLink } from '@/components/site/PageTransition';
import { HeroOffersMarquee } from '@/components/site/HeroOffersMarquee';
import { ProductVisual } from '@/components/ui/ProductVisual';
import { ArtStage } from '@/components/themes/art/ArtStage';
import { ArtRow } from '@/components/themes/art/ArtRow';

interface HeroProps {
  shop: ShopConfig;
  copy: ShopCopy;
  featuredProducts: Product[];
}

/**
 * Editorial atelier hero with masked serif reveal, IST cutoff strip, and framed showcase.
 * Preserves the single GSAP hero timeline and full reduced-motion safety.
 */
export function Hero({ shop, copy, featuredProducts }: HeroProps) {
  const containerRef = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const showcase = featuredProducts.slice(0, 3);
  const headlineLines = copy.heroTitle.split('\n').filter(Boolean);

  useGSAP(
    () => {
      if (!ensureGsapRegistered() || reduced) return;

      gsap.from('[data-hero-line]', {
        yPercent: 45,
        autoAlpha: 0,
        duration: 0.52,
        stagger: 0.06,
        ease: EASE_REVEAL,
      });
      gsap.from('[data-hero-cta]', {
        y: 12,
        autoAlpha: 0,
        duration: 0.45,
        delay: 0.14,
        ease: EASE_REVEAL,
      });
      gsap.from('[data-hero-plate]', {
        scale: 0.98,
        y: 14,
        duration: 0.55,
        delay: 0.1,
        ease: EASE_REVEAL,
      });
      gsap.from('[data-hero-item]', {
        y: 16,
        autoAlpha: 0,
        duration: 0.5,
        stagger: 0.06,
        delay: 0.16,
        ease: EASE_REVEAL,
      });
    },
    { scope: containerRef, dependencies: [reduced] },
  );

  return (
    <section
      ref={containerRef}
      className="paper-grain relative overflow-hidden border-b border-ink/12 bg-cream pt-3 pb-16 sm:pt-4 sm:pb-24"
    >
      <ArtStage />
      <HeroOffersMarquee shop={shop} />

      <div className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-6 sm:pt-10">
        <div className="mx-auto max-w-3xl text-center">
          <ArtRow hero />
          <p className="inline-flex items-center gap-2 rounded-[var(--radius-tile)] border border-ink/15 bg-butter/60 px-3 py-1 text-[11px] font-semibold tracking-[0.1em] text-ink uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            <span>{copy.heroEyebrow}</span>
          </p>

          <h1 className="font-display mt-5 text-[clamp(2.5rem,6.6vw,4.75rem)] leading-[1.06] font-semibold tracking-[-0.025em] text-ink">
            {headlineLines.map((line, index) => (
              <span key={index} className="block overflow-hidden pb-2">
                <span
                  data-hero-line
                  className={`block ${index > 0 ? 'italic text-accent' : 'text-ink'}`}
                >
                  {line}
                </span>
              </span>
            ))}
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-[15.5px] leading-[1.6] text-ink/80 sm:text-base">
            {copy.heroSubtitle}
          </p>

          <div
            data-hero-cta
            className="mt-7 flex flex-wrap items-center justify-center gap-3"
          >
            <TransitionLink
              href={`/s/${shop.slug}/menu`}
              className="group inline-flex min-h-12 items-center gap-2.5 rounded-[var(--radius-button)] bg-ink px-6 py-3 text-sm font-semibold text-cream transition-opacity hover:opacity-90"
            >
              <span>{copy.heroPrimaryCta}</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </TransitionLink>

            <TransitionLink
              href={`/s/${shop.slug}/custom`}
              className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-button)] border border-ink/25 bg-cream px-5 py-3 text-sm font-semibold text-ink transition-colors duration-200 hover:bg-butter"
            >
              <span>{copy.heroSecondaryCta}</span>
            </TransitionLink>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs font-medium text-ink/70">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Same-day cutoff: {formatTime12h(shop.sameDayCutoff)} IST
            </span>
            <span>{shop.hours}</span>
          </div>
        </div>

        {/* Architectural showcase ledger frame */}
        <div
          data-hero-plate
          className="mt-10 rounded-[var(--radius-card)] border border-ink/15 bg-butter/40 p-4 shadow-[var(--shadow-warm)] sm:mt-12 sm:p-6"
        >
          {shop.heroImage ? (
            <div className="grid items-center gap-5 md:grid-cols-12">
              <div data-hero-item className="md:col-span-7">
                <ProductVisual
                  name={`${shop.name} spread`}
                  shape="wide"
                  bg="transparent"
                  image={shop.heroImage}
                  priority
                  className="h-56 w-full sm:h-72"
                  imageClassName="h-full w-full object-contain scale-105"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 md:col-span-5">
                {showcase.slice(0, 2).map((product) => (
                  <TransitionLink
                    key={product.id}
                    data-hero-item
                    href={
                      product.orderStyle === 'enquiry'
                        ? `/s/${shop.slug}/custom`
                        : `/s/${shop.slug}/menu?category=${product.category}`
                    }
                    className="atelier-card-hover group rounded-[var(--radius-card)] border border-ink/12 bg-cream p-3 text-left hover:border-ink/35"
                  >
                    <ProductVisual
                      productId={product.id}
                      name={product.name}
                      shape={product.shape}
                      bg={product.bg}
                      image={product.image}
                      className="h-28 w-full"
                    />
                    <p className="mt-2.5 font-heading text-xs font-semibold text-ink sm:text-sm">
                      {product.name}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold tabular-nums text-accent">
                      {formatInr(product.pricePaise)}
                    </p>
                  </TransitionLink>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {showcase.map((product) => (
                <TransitionLink
                  key={product.id}
                  data-hero-item
                  href={
                    product.orderStyle === 'enquiry'
                      ? `/s/${shop.slug}/custom`
                      : `/s/${shop.slug}/menu?category=${product.category}`
                  }
                  className="atelier-card-hover group flex flex-col items-center rounded-[var(--radius-card)] border border-ink/12 bg-cream p-4 text-center hover:border-ink/35"
                >
                  <ProductVisual
                    productId={product.id}
                    name={product.name}
                    shape={product.shape}
                    bg="transparent"
                    image={product.image}
                    priority
                    className="h-44 w-full sm:h-48"
                    imageClassName="h-full w-full object-contain"
                  />
                  <p className="mt-3 font-heading text-sm font-semibold text-ink">{product.name}</p>
                  <p className="mt-0.5 text-xs font-medium tabular-nums text-ink/70">{formatInr(product.pricePaise)}</p>
                </TransitionLink>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
