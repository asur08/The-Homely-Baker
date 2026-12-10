'use client';

import type { Product } from '@/lib/types';
import { ProductCard } from '@/components/menu/ProductCard';

interface MenuProductGridProps {
  shopSlug: string;
  products: Product[];
  /** Products to tag "Bestseller". */
  bestsellerIds?: ReadonlySet<string>;
  simpleQtyById: Map<string, number>;
  onAddSimple: (product: Product, sourceEl?: HTMLElement | null) => void;
  onSetSimpleQty: (productId: string, qty: number, unitPricePaise: number) => void;
  onOpenOptions: (product: Product) => void;
  onAddToBox: (product: Product, sourceEl?: HTMLElement | null) => void;
  onResetFilters: () => void;
}

/**
 * Filtered product card grid with empty-state reset action.
 */
export function MenuProductGrid({
  shopSlug,
  products,
  bestsellerIds,
  simpleQtyById,
  onAddSimple,
  onSetSimpleQty,
  onOpenOptions,
  onAddToBox,
  onResetFilters,
}: MenuProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-ink/20 bg-butter/30 p-8 text-center">
        <p className="text-sm font-medium text-ink">No bakes match those filters.</p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-3 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream"
        >
          Reset filters
        </button>
      </div>
    );
  }

  return (
    <div data-testid="product-grid" className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          shopSlug={shopSlug}
          product={product}
          bestseller={bestsellerIds?.has(product.id) ?? false}
          simpleQty={simpleQtyById.get(product.id) ?? 0}
          onAddSimple={onAddSimple}
          onSetSimpleQty={(id, qty) => onSetSimpleQty(id, qty, product.pricePaise)}
          onOpenOptions={onOpenOptions}
          onAddToBox={onAddToBox}
        />
      ))}
    </div>
  );
}
