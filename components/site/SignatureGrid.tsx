import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { formatInr } from '@/lib/format';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import { ShapePlaceholder } from '@/components/ui/ShapePlaceholder';

interface SignatureGridProps {
  shop: ShopConfig;
  copy: ShopCopy;
  products: Product[];
}

/**
 * Displays featured and signature bakes with ShapePlaceholders and formatted INR prices.
 */
export function SignatureGrid({ shop, copy, products }: SignatureGridProps) {
  const active = products.filter((p) => p.active);
  const ordered = [
    ...active.filter((p) => p.featured),
    ...active.filter((p) => !p.featured),
  ].slice(0, 6);

  return (
    <section className="border-t border-ink/10 bg-butter/25 py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              {copy.signatureHeading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/75 sm:text-base">
              {copy.signatureSubtitle}
            </p>
          </div>

          <Link
            href={`/s/${shop.slug}/menu`}
            className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-cream px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-primary"
          >
            <span>Browse all {active.length} items</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ordered.map((product) => {
            const href =
              product.orderStyle === 'enquiry'
                ? `/s/${shop.slug}/custom`
                : `/s/${shop.slug}/menu?category=${product.category}`;
            const priceLabel =
              product.orderStyle === 'enquiry'
                ? `From ${formatInr(product.pricePaise)}`
                : formatInr(product.pricePaise);

            return (
              <article
                key={product.id}
                className="group flex flex-col justify-between rounded-[var(--radius-card)] border border-ink/10 bg-cream p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-warm)]"
              >
                <div>
                  <ShapePlaceholder
                    shape={product.shape}
                    bg={product.bg}
                    label={product.name}
                    className="h-44 w-full"
                  />

                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    {product.eggless && (
                      <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-[11px] font-semibold text-success-ink">
                        Eggless
                      </span>
                    )}
                    {product.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-butter/80 px-2.5 py-0.5 text-[11px] font-medium text-ink/80"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <h3 className="mt-3 font-heading text-lg font-semibold leading-snug text-ink">
                    {product.name}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink/75">{product.tagline}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-ink/10 pt-3.5">
                  <div>
                    <p className="text-base font-bold text-ink">{priceLabel}</p>
                    <p className="text-[11px] text-ink/75">{product.unit}</p>
                  </div>

                  <Link
                    href={href}
                    className="inline-flex items-center gap-1 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-ink hover:text-cream"
                  >
                    <span>{product.orderStyle === 'enquiry' ? 'Request quote' : 'Order'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
