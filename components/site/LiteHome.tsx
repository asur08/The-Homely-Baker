import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import { MenuClient } from '@/components/menu/MenuClient';
import { ArtStage } from '@/components/themes/art/ArtStage';

interface LiteHomeProps {
  shop: ShopConfig;
  copy: ShopCopy;
  products: Product[];
  soldOutProductIdsByDay?: Record<string, string[]>;
}

/** Light home page: editorial welcome header followed immediately by the menu. */
export function LiteHome({ shop, copy, products, soldOutProductIdsByDay }: LiteHomeProps) {
  return (
    <div data-testid="lite-home">
      <section className="relative mx-auto max-w-6xl overflow-hidden border-b border-ink/10 px-4 pt-6 pr-24 pb-5 sm:px-6 sm:pr-48">
        <ArtStage variant="corner" />
        <p className="text-[11px] font-semibold tracking-[0.12em] text-ink/65 uppercase">{shop.area}</p>
        <h1 className="font-display mt-1.5 text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
          {shop.name}
        </h1>
        <p className="mt-1 text-sm text-ink/75">{shop.tagline}</p>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-ink/80">{copy.heroSubtitle}</p>
      </section>
      {/* A wide picture first, so the food shows before the menu: the cover photo, or drawn bakes (lib/storefront-look.ts). */}
      {shop.heroImage && (
        <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6" data-testid="shop-hero">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={shop.heroImage}
            alt={`Bakes from ${shop.name}`}
            width={1200}
            height={520}
            decoding="async"
            fetchPriority="high"
            className="aspect-[60/26] w-full rounded-[var(--radius-card)] border border-ink/10 object-cover"
          />
        </div>
      )}
      <MenuClient shop={shop} products={products} lite hidePageHeading soldOutProductIdsByDay={soldOutProductIdsByDay} />
    </div>
  );
}
