'use client';

import { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ensureGsapRegistered, gsap, ScrollTrigger, useGSAP } from '@/lib/anim/gsap';
import { usePrefersReducedMotion } from '@/lib/anim/reduced-motion';
import { formatInr } from '@/lib/format';
import { productPanelBackground } from '@/lib/themes';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import { TransitionLink } from '@/components/site/PageTransition';
import { ProductVisual } from '@/components/ui/ProductVisual';

interface SignatureCarouselProps {
  shop: ShopConfig;
  copy: ShopCopy;
  products: Product[];
}

function getActionLabel(style: Product['orderStyle']): string {
  if (style === 'box') return 'Add to a box';
  if (style === 'options') return 'Choose options';
  if (style === 'enquiry') return 'Enquire';
  return 'Add to basket';
}

function getActionHref(slug: string, product: Product): string {
  return product.orderStyle === 'enquiry'
    ? `/s/${slug}/custom?product=${product.id}`
    : `/s/${slug}/menu?category=${product.category}`;
}

/**
 * Full-screen pinned ScrollTrigger carousel on desktop (rolling round items / tilting non-round)
 * with background color morphing, odometer counter, and clean mobile vertical blocks.
 */
export function SignatureCarousel({ shop, copy, products }: SignatureCarouselProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);

  const activeProducts = products.filter((p) => p.active);
  const featured = activeProducts.filter((p) => p.featured);
  const slides = (featured.length >= 2 ? featured : activeProducts).slice(0, 7);
  const current = slides[activeIndex] ?? slides[0];

  useGSAP(
    () => {
      if (!ensureGsapRegistered() || reduced || slides.length <= 1 || typeof window === 'undefined') return;

      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px)', () => {
        const triggerEl = stageRef.current;
        if (!triggerEl) return;

        const st = ScrollTrigger.create({
          trigger: triggerEl,
          start: 'top top',
          end: () => `+=${Math.max(1, slides.length - 1) * 520}`,
          pin: true,
          scrub: 0.4,
          snap: {
            snapTo: 1 / Math.max(1, slides.length - 1),
            duration: { min: 0.25, max: 0.55 },
            ease: 'power2.inOut',
          },
          onUpdate: (self) => {
            const idx = Math.min(
              slides.length - 1,
              Math.max(0, Math.round(self.progress * (slides.length - 1))),
            );
            // The panel colour follows activeIndex; its CSS transition does the fade.
            setActiveIndex(idx);
          },
        });

        return () => st.kill();
      });

      return () => mm.revert();
    },
    { scope: stageRef, dependencies: [reduced, slides.length] },
  );

  useGSAP(
    () => {
      if (!ensureGsapRegistered() || reduced || !current) return;
      const isRound = current.shape === 'round';
      gsap.fromTo(
        '[data-sig-visual]',
        {
          x: 90,
          autoAlpha: 0,
          rotation: isRound ? 140 : 8,
          scale: 0.9,
        },
        {
          x: 0,
          autoAlpha: 1,
          rotation: 0,
          scale: 1,
          duration: 0.65,
          ease: 'power3.out',
        },
      );
      gsap.fromTo(
        '[data-sig-text]',
        { y: 20, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out' },
      );
    },
    { scope: stageRef, dependencies: [activeIndex, reduced] },
  );

  if (!current) return null;
  const totalLabel = String(slides.length).padStart(2, '0');

  return (
    <section aria-label={copy.signatureHeading} className="relative">
      {/* Desktop pinned showcase */}
      <div
        ref={stageRef}
        className="hidden min-h-screen md:block"
      >
        <div
          ref={bgRef}
          style={{ backgroundColor: productPanelBackground(current.bg) }}
          className="relative flex min-h-screen flex-col justify-between px-10 py-24 text-ink transition-colors duration-500 motion-reduce:transition-none lg:px-16"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-[0.18em] text-ink/80 uppercase">
              {copy.signatureHeading}
            </span>
            <TransitionLink
              href={`/s/${shop.slug}/menu`}
              className="rounded-full border border-ink/20 bg-cream/70 px-4 py-1.5 text-xs font-semibold text-ink hover:bg-cream"
            >
              Browse all {activeProducts.length} items →
            </TransitionLink>
          </div>

          <div className="my-auto grid items-center gap-8 md:grid-cols-12">
            <div data-sig-text className="space-y-4 md:col-span-5">
              <h2 className="font-display text-5xl leading-[0.98] font-extrabold tracking-tight text-ink lg:text-6xl">
                {current.name}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {current.eggless && (
                  <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success-ink">
                    Eggless
                  </span>
                )}
                {current.tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-cream/75 px-2.5 py-0.5 text-xs font-medium text-ink/80"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div data-sig-visual className="flex justify-center md:col-span-4">
              <ProductVisual
                productId={current.id}
                name={current.name}
                shape={current.shape}
                bg="transparent"
                image={current.image}
                className="h-72 w-72 lg:h-96 lg:w-96"
              />
            </div>

            <div className="flex flex-col items-end justify-end gap-4 md:col-span-3">
              {/* Vertical dots */}
              <div className="-mr-4 mb-6 flex flex-col" role="tablist" aria-label="Signature items">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-label={`Show ${slide.name}`}
                    aria-selected={idx === activeIndex}
                    onClick={() => setActiveIndex(idx)}
                    className="group inline-flex h-11 w-11 items-center justify-center"
                  >
                    {/* The dot stays small; the button around it is a 44px tap area (design audit F11). */}
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 rounded-full transition-all ${
                        idx === activeIndex ? 'scale-125 bg-ink' : 'bg-ink/25 group-hover:bg-ink/50'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <div data-sig-text className="max-w-xs space-y-2 text-right">
                <p className="font-heading text-sm font-bold text-ink">{current.tagline}</p>
                {current.description && (
                  <p className="text-xs leading-relaxed text-ink/75">{current.description}</p>
                )}
                <p className="text-lg font-extrabold text-ink">
                  {current.orderStyle === 'enquiry'
                    ? `From ${formatInr(current.pricePaise)}`
                    : formatInr(current.pricePaise)}
                </p>
                <div className="pt-1">
                  <TransitionLink
                    href={getActionHref(shop.slug, current)}
                    className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-cream transition-transform hover:-translate-y-0.5"
                  >
                    <span>{getActionLabel(current.orderStyle)}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </TransitionLink>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-end justify-between">
            <div className="font-display text-3xl font-extrabold text-ink">
              <span>{String(activeIndex + 1).padStart(2, '0')}</span>
              <span className="ml-1 text-base font-semibold text-ink/75">/{totalLabel}</span>
            </div>
            <span className="text-xs font-medium text-ink/75">Scroll or click dots</span>
          </div>
        </div>
      </div>

      {/* Mobile stacked full-bleed signature blocks */}
      <div className="md:hidden">
        {slides.map((slide, idx) => (
          <article
            key={slide.id}
            style={{ backgroundColor: productPanelBackground(slide.bg) }}
            className="flex min-h-[78vh] flex-col justify-between px-5 py-10 text-ink"
          >
            <div className="flex items-center justify-between text-xs font-bold text-ink/80">
              <span>
                {String(idx + 1).padStart(2, '0')} / {totalLabel}
              </span>
              <span className="tracking-[0.16em] uppercase">{copy.signatureHeading}</span>
            </div>

            <div className="my-6 space-y-4">
              <h2 className="font-display text-3xl leading-tight font-extrabold text-ink">
                {slide.name}
              </h2>
              <ProductVisual
                productId={slide.id}
                name={slide.name}
                shape={slide.shape}
                bg="transparent"
                image={slide.image}
                className="mx-auto h-56 w-56"
              />
            </div>

            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-ink/80">{slide.tagline}</p>
              <div className="flex items-center justify-between">
                <span className="text-lg font-extrabold text-ink">
                  {slide.orderStyle === 'enquiry'
                    ? `From ${formatInr(slide.pricePaise)}`
                    : formatInr(slide.pricePaise)}
                </span>
                <TransitionLink
                  href={getActionHref(shop.slug, slide)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream"
                >
                  <span>{getActionLabel(slide.orderStyle)}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </TransitionLink>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
