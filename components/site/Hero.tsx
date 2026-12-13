'use client';

import { useRef } from 'react';
import { ArrowRight, Clock, Sparkles } from 'lucide-react';
import { EASE_REVEAL, ensureGsapRegistered, gsap, useGSAP } from '@/lib/anim/gsap';
import { usePrefersReducedMotion } from '@/lib/anim/reduced-motion';
import { formatInr, formatTime12h } from '@/lib/format';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import { TransitionLink } from '@/components/site/PageTransition';
import { HeroOffersMarquee } from '@/components/site/HeroOffersMarquee';
import { ProductVisual } from '@/components/ui/ProductVisual';

interface HeroProps {
  shop: ShopConfig;
  copy: ShopCopy;
  featuredProducts: Product[];
}

/**
 * Editorial full-bleed hero with masked headline reveal, floating crumbs, and elliptical hero plate.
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
        yPercent: 110,
        duration: 0.85,
        stagger: 0.09,
        ease: EASE_REVEAL,
      });
      gsap.from('[data-hero-cta]', {
        y: 18,
        autoAlpha: 0,
        duration: 0.65,
        delay: 0.25,
        ease: EASE_REVEAL,
      });
      gsap.from('[data-hero-plate]', {
        scale: 0.94,
        y: 28,
        duration: 0.9,
        delay: 0.15,
        ease: EASE_REVEAL,
      });
      gsap.from('[data-hero-item]', {
        y: 36,
        autoAlpha: 0,
        duration: 0.75,
        stagger: 0.1,
        delay: 0.28,
        ease: EASE_REVEAL,
      });
    },
    { scope: containerRef, dependencies: [reduced] },
  );

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden bg-primary/85 pt-3 pb-24 sm:pt-4 sm:pb-32"
    >
      <HeroOffersMarquee shop={shop} />

      {/* Subtle floating crumb motes */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute top-28 left-[12%] h-2.5 w-2.5 rotate-12 rounded-sm bg-ink/20" />
        <span className="absolute top-40 right-[14%] h-2 w-2 rounded-full bg-accent/40" />
        <span className="absolute top-64 left-[20%] h-1.5 w-1.5 rounded-full bg-ink/25" />
      </div>

      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
        <p className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-cream/90 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-ink">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          <span>{copy.heroEyebrow}</span>
        </p>

        <h1 className="font-display mt-5 text-[clamp(2.5rem,7.6vw,5.4rem)] leading-[0.98] font-extrabold tracking-[-0.03em] text-ink">
          {headlineLines.map((line, index) => (
            <span key={index} className="block overflow-hidden pb-1">
              <span
                data-hero-line
                className={`block ${index > 0 ? 'text-accent' : 'text-ink'}`}
              >
                {line}
              </span>
            </span>
          ))}
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink/80 sm:text-base">
          {copy.heroSubtitle}
        </p>

        <div
          data-hero-cta
          className="mt-6 flex flex-wrap items-center justify-center gap-3.5"
        >
          <TransitionLink
            href={`/s/${shop.slug}/menu`}
            className="group inline-flex items-center gap-3 rounded-full bg-ink py-2.5 pr-2.5 pl-6 text-sm font-semibold text-cream shadow-[var(--shadow-warm)] transition-transform duration-200 hover:-translate-y-0.5"
          >
            <span>{copy.heroPrimaryCta}</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-cream text-ink transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-45">
              <ArrowRight className="h-4 w-4" />
            </span>
          </TransitionLink>

          <TransitionLink
            href={`/s/${shop.slug}/custom`}
            className="inline-flex items-center gap-2 rounded-full border border-ink/25 bg-cream/90 px-5 py-3 text-sm font-semibold text-ink transition-colors duration-200 hover:bg-butter"
          >
            <span>{copy.heroSecondaryCta}</span>
          </TransitionLink>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs font-medium text-ink/70">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-accent" />
            Same-day cutoff: {formatTime12h(shop.sameDayCutoff)} IST
          </span>
          <span>{shop.hours}</span>
        </div>
      </div>

      {/* White elliptical "plate" bleeding into the Deals band */}
      <div
        data-hero-plate
        className="mx-auto mt-10 max-w-5xl rounded-t-[48%] border-t border-ink/10 bg-cream px-5 pt-10 pb-16 shadow-[var(--shadow-warm)] sm:mt-14 sm:px-10 sm:pt-14 sm:pb-24"
      >
        {shop.heroImage ? (
          <div className="grid items-center gap-6 md:grid-cols-12">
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
                  className="group rounded-[var(--radius-card)] border border-ink/10 bg-cream p-3 text-left transition-transform duration-200 hover:-translate-y-1"
                >
                  <ProductVisual
                    productId={product.id}
                    name={product.name}
                    shape={product.shape}
                    bg={product.bg}
                    image={product.image}
                    className="h-28 w-full"
                  />
                  <p className="mt-2 font-heading text-xs font-semibold text-ink sm:text-sm">
                    {product.name}
                  </p>
                  <p className="text-xs font-bold text-accent">{formatInr(product.pricePaise)}</p>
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
                className="group flex flex-col items-center rounded-[var(--radius-card)] p-3 text-center transition-transform duration-200 hover:-translate-y-1.5"
              >
                <ProductVisual
                  productId={product.id}
                  name={product.name}
                  shape={product.shape}
                  bg="transparent"
                  image={product.image}
                  priority
                  className="h-44 w-full sm:h-48"
                  imageClassName="h-full w-full object-contain group-hover:scale-105"
                />
                <p className="mt-2 font-heading text-sm font-bold text-ink">{product.name}</p>
                <p className="text-xs text-ink/70">{formatInr(product.pricePaise)}</p>
              </TransitionLink>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
