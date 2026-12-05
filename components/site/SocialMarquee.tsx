import { ArrowRight, MapPin, MessageCircle } from 'lucide-react';
import type { Product, ShopConfig } from '@/lib/types';
import { TransitionLink } from '@/components/site/PageTransition';
import { ProductVisual } from '@/components/ui/ProductVisual';

interface SocialMarqueeProps {
  shop: ShopConfig;
  products: Product[];
}

/**
 * Infinite product marquee, butter-tinted 3-column contact strip, and final Hungry yet CTA.
 */
export function SocialMarquee({ shop, products }: SocialMarqueeProps) {
  const active = products.filter((p) => p.active);
  const stripItems = [...active, ...active];
  const waDigits = shop.whatsapp.replace(/\D/g, '');
  const waHref = `https://wa.me/${waDigits}`;

  return (
    <>
      {active.length > 0 && (
        <section className="overflow-hidden py-10">
          <div className="mx-auto mb-5 max-w-6xl px-4 text-center sm:px-6">
            <p className="text-[11px] font-bold tracking-[0.16em] text-accent uppercase">
              Fresh from our kitchen
            </p>
            <p className="font-display mt-1 text-xl font-bold text-ink">
              {shop.instagram ?? shop.name}
            </p>
          </div>
          <div className="flex w-max gap-4 animate-marquee hover:[animation-play-state:paused]">
            {stripItems.map((product, i) => (
              <div
                key={`${product.id}-${i}`}
                style={{ backgroundColor: product.bg }}
                className="flex h-44 w-44 shrink-0 items-center justify-center rounded-[var(--radius-card)] p-4"
              >
                <ProductVisual
                  name={product.name}
                  shape={product.shape}
                  bg="transparent"
                  image={product.image}
                  withShadow={false}
                  className="h-full w-full"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-butter/65 py-10">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 text-center sm:grid-cols-3 sm:px-6">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-ink/60 uppercase">
              Orders &amp; quotes
            </p>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1.5 font-heading text-base font-bold text-ink hover:text-accent"
            >
              <MessageCircle className="h-4 w-4 text-accent" />
              <span>WhatsApp +{waDigits}</span>
            </a>
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-ink/60 uppercase">
              Follow the bakes
            </p>
            <p className="mt-1 font-heading text-base font-bold text-ink">
              {shop.instagram ?? shop.name}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-ink/60 uppercase">
              Where to find us
            </p>
            <p className="mt-1 inline-flex items-center gap-1 font-heading text-base font-bold text-ink">
              <MapPin className="h-4 w-4 text-accent" />
              <span>{shop.area}</span>
            </p>
          </div>
        </div>
      </section>

      <section className="bg-primary/65 px-4 pt-14 pb-16 text-center sm:px-6 sm:pt-20 sm:pb-20">
        <h2 className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-6xl">
          Hungry yet?
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-ink/80">
          Pick your batch, choose your pickup or delivery slot, and confirm in 30 seconds.
        </p>
        <div className="mt-6">
          <TransitionLink
            href={`/s/${shop.slug}/menu`}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-semibold text-cream shadow-[var(--shadow-warm)] transition-transform duration-200 hover:-translate-y-0.5"
          >
            <span>Open the menu</span>
            <ArrowRight className="h-4 w-4" />
          </TransitionLink>
        </div>
      </section>
    </>
  );
}
