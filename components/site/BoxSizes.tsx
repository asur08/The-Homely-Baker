'use client';

import { useRef } from 'react';
import { EASE_REVEAL, ensureGsapRegistered, gsap, ScrollTrigger, useGSAP } from '@/lib/anim/gsap';
import { usePrefersReducedMotion } from '@/lib/anim/reduced-motion';
import { formatInr } from '@/lib/format';
import { isProductAllowedInBox } from '@/lib/pricing';
import type { Product, ShopConfig } from '@/lib/types';
import { TransitionLink } from '@/components/site/PageTransition';
import { ProductVisual } from '@/components/ui/ProductVisual';

interface BoxSizesProps {
  shop: ShopConfig;
  products: Product[];
}

const NUMERAL_TINTS = ['var(--c-primary)', 'var(--c-butter)', 'var(--c-accent)'] as const;

/**
 * Giant pastel-numeral box size showcase matching the reference reel (4 / 6 / 12 columns).
 */
export function BoxSizes({ shop, products }: BoxSizesProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

  const box = shop.boxes[0];
  const boxProducts = box ? products.filter((p) => isProductAllowedInBox(p, box.group)) : [];

  useGSAP(
    () => {
      if (!ensureGsapRegistered() || reduced || !box || boxProducts.length === 0) return;

      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 92%',
        once: true,
        onEnter: () => {
          gsap.from('[data-box-numeral]', {
            y: 42,
            opacity: 0,
            duration: 0.65,
            stagger: 0.1,
            ease: EASE_REVEAL,
            clearProps: 'transform,opacity',
          });
          gsap.from('[data-box-photo]', {
            y: 28,
            rotation: -6,
            opacity: 0,
            duration: 0.75,
            stagger: 0.1,
            ease: EASE_REVEAL,
            clearProps: 'transform,opacity',
          });
        },
      });
      ScrollTrigger.refresh();
    },
    { scope: sectionRef, dependencies: [reduced, box?.id, boxProducts.length] },
  );

  if (!box || boxProducts.length === 0) return null;

  const prices = boxProducts.map((p) => p.pricePaise);
  const minPricePaise = Math.min(...prices);
  const maxPricePaise = Math.max(...prices);
  const priceVerb = minPricePaise === maxPricePaise ? 'for' : 'from';

  return (
    <section ref={sectionRef} className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mb-10 text-center">
        <p className="text-[11px] font-bold tracking-[0.14em] text-accent uppercase">
          {box.name}
        </p>
        <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Pick your box size
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
        {box.sizes.map((sizeOpt, index) => {
          const sampleProduct = boxProducts[index % boxProducts.length];
          const tint = NUMERAL_TINTS[index % NUMERAL_TINTS.length];
          return (
            <TransitionLink
              key={sizeOpt.size}
              href={`/s/${shop.slug}/menu?box=${box.id}&size=${sizeOpt.size}`}
              className="group relative flex flex-col items-center rounded-[var(--radius-card)] p-6 text-center transition-transform duration-200 hover:-translate-y-1.5"
            >
              <div className="relative flex h-56 w-full items-center justify-center">
                <span
                  data-box-numeral
                  aria-hidden="true"
                  style={{ color: tint }}
                  className="font-display pointer-events-none absolute top-0 right-6 text-[7.5rem] leading-none font-extrabold opacity-85 select-none sm:text-[9rem]"
                >
                  {sizeOpt.size}
                </span>
                {sampleProduct && (
                  <div data-box-photo className="relative z-10 h-44 w-44 sm:h-48 sm:w-48">
                    <ProductVisual
                      name={sampleProduct.name}
                      shape={sampleProduct.shape}
                      bg="transparent"
                      image={sampleProduct.image}
                      className="h-full w-full"
                      imageClassName="h-full w-full object-contain group-hover:scale-105 group-hover:rotate-3"
                    />
                  </div>
                )}
              </div>

              <h3 className="font-heading mt-2 text-lg font-bold text-ink">{sizeOpt.label}</h3>
              <p className="mt-1 text-sm font-semibold text-accent">
                {sizeOpt.size} treats {priceVerb} {formatInr(minPricePaise * sizeOpt.size)}
              </p>
              <span className="mt-2 text-xs font-medium text-ink/75 group-hover:text-ink">
                Build this box →
              </span>
            </TransitionLink>
          );
        })}
      </div>
    </section>
  );
}
