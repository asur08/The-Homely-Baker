import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import { MenuClient } from '@/components/menu/MenuClient';

interface LiteHomeProps {
  shop: ShopConfig;
  copy: ShopCopy;
  products: Product[];
  soldOutProductIdsByDay?: Record<string, string[]>;
}

/** Light home page: a short welcome, then the menu, so customers can order from the first screen. */
export function LiteHome({ shop, copy, products, soldOutProductIdsByDay }: LiteHomeProps) {
  return (
    <div data-testid="lite-home">
      <section className="mx-auto max-w-6xl px-4 pt-6 pb-2">
        <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">{shop.name}</h1>
        <p className="mt-1 text-sm text-ink/75">{shop.tagline}</p>
        <p className="mt-3 max-w-2xl text-sm text-ink/80">{copy.heroSubtitle}</p>
      </section>
      <MenuClient shop={shop} products={products} lite soldOutProductIdsByDay={soldOutProductIdsByDay} />
    </div>
  );
}
