import Link from 'next/link';
import { ArrowRight, Clock, Sparkles } from 'lucide-react';
import { formatInr } from '@/lib/format';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import { ShapePlaceholder } from '@/components/ui/ShapePlaceholder';

interface HeroProps {
  shop: ShopConfig;
  copy: ShopCopy;
  featuredProducts: Product[];
}

/**
 * Editorial two-column storefront hero with layered ShapePlaceholder showcase and primary CTAs.
 */
export function Hero({ shop, copy, featuredProducts }: HeroProps) {
  const showcase = featuredProducts.slice(0, 3);

  return (
    <section className="relative overflow-hidden border-b border-ink/10 bg-gradient-to-b from-primary/45 via-cream to-cream">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
        <div className="space-y-6 lg:col-span-7">
          <p className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-cream/90 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-ink">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>{copy.heroEyebrow}</span>
          </p>

          <h1 className="font-display text-4xl leading-[1.08] font-semibold tracking-tight text-ink sm:text-5xl lg:text-[3.25rem]">
            {copy.heroTitle}
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-ink/80 sm:text-lg">
            {copy.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <Link
              href={`/s/${shop.slug}/menu`}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-cream shadow-[var(--shadow-warm)] transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span>{copy.heroPrimaryCta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href={`/s/${shop.slug}/custom`}
              className="inline-flex items-center gap-2 rounded-full border border-ink/25 bg-cream px-6 py-3 text-sm font-semibold text-ink transition-colors duration-200 hover:bg-butter"
            >
              <span>{copy.heroSecondaryCta}</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-ink/75">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-accent" />
              Same-day cutoff: {shop.sameDayCutoff} IST
            </span>
            <span>{shop.hours}</span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="grid grid-cols-2 gap-3.5 rounded-[var(--radius-modal)] border border-ink/10 bg-butter/45 p-4 shadow-[var(--shadow-warm)]">
            {showcase.map((product, index) => (
              <Link
                key={product.id}
                href={`/s/${shop.slug}/menu?category=${product.category}`}
                className={`group flex flex-col justify-between rounded-[var(--radius-card)] border border-ink/10 bg-cream p-3 transition-transform duration-300 hover:-translate-y-1 ${
                  index === 0 ? 'col-span-2 sm:flex-row sm:items-center sm:gap-4' : ''
                }`}
              >
                <ShapePlaceholder
                  shape={product.shape}
                  bg={product.bg}
                  label={product.name}
                  className={index === 0 ? 'h-32 w-full shrink-0 sm:w-36' : 'h-28 w-full'}
                />
                <div className="mt-3 flex flex-1 flex-col justify-between gap-1 sm:mt-0">
                  <span className="text-[11px] font-semibold tracking-wide text-accent uppercase">
                    {product.tags[0] ?? 'Small batch'}
                  </span>
                  <p className="font-heading text-sm font-semibold leading-snug text-ink">
                    {product.name}
                  </p>
                  <p className="text-xs font-semibold text-ink/75">
                    {formatInr(product.pricePaise)}{' '}
                    <span className="font-normal text-ink/60">/ {product.unit}</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
