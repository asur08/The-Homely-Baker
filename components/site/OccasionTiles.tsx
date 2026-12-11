'use client';

import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { EASE_REVEAL, ensureGsapRegistered, gsap, ScrollTrigger, useGSAP } from '@/lib/anim/gsap';
import { usePrefersReducedMotion } from '@/lib/anim/reduced-motion';
import type { ShopConfig, ShopCopy } from '@/lib/types';
import { TransitionLink } from '@/components/site/PageTransition';

interface OccasionTilesProps {
  shop: ShopConfig;
  copy: ShopCopy;
}

/**
 * Config-driven occasion tiles with staggered GSAP scroll reveal, linking to `/menu?occasion=<id>`.
 */
export function OccasionTiles({ shop, copy }: OccasionTilesProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (!ensureGsapRegistered() || reduced || shop.occasions.length === 0) return;

      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 92%',
        once: true,
        onEnter: () => {
          gsap.from('[data-occasion-tile]', {
            y: 36,
            opacity: 0,
            duration: 0.6,
            stagger: 0.07,
            ease: EASE_REVEAL,
            clearProps: 'transform,opacity',
          });
        },
      });
      ScrollTrigger.refresh();
    },
    { scope: sectionRef, dependencies: [reduced, shop.occasions.length] },
  );

  if (shop.occasions.length === 0) return null;

  return (
    <section ref={sectionRef} className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-4xl">
          {copy.occasionsHeading}
        </h2>
        <TransitionLink
          href={`/s/${shop.slug}/menu`}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-accent transition-opacity hover:opacity-80"
        >
          View full menu →
        </TransitionLink>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {shop.occasions.map((occasion, index) => (
          <TransitionLink
            key={occasion.id}
            data-occasion-tile
            href={`/s/${shop.slug}/menu?occasion=${occasion.id}`}
            className="group flex flex-col justify-between rounded-[var(--radius-tile)] border border-ink/10 bg-butter/45 p-5 transition-all duration-200 hover:-translate-y-1 hover:border-accent/40 hover:bg-primary/50"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-cream text-xs font-bold text-ink">
                {String(index + 1).padStart(2, '0')}
              </span>
              <ArrowUpRight className="h-4 w-4 text-ink/50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
            </div>

            <div className="mt-6">
              <h3 className="font-heading text-base font-bold text-ink">{occasion.label}</h3>
              {occasion.description && (
                <p className="mt-1 text-xs leading-relaxed text-ink/70">{occasion.description}</p>
              )}
            </div>
          </TransitionLink>
        ))}
      </div>
    </section>
  );
}
