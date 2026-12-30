'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Minus, Plus, Star } from 'lucide-react';
import { formatInr } from '@/lib/format';
import { hasEgglessOption } from '@/lib/pricing';
import type { BoxDefinition, Product } from '@/lib/types';
import { boxSizesText } from '@/lib/box-sizes';
import { ProductVisual } from '@/components/ui/ProductVisual';
import { DietMark } from '@/components/ui/DietMark';
import { useBump } from '@/lib/anim/use-bump';

interface ProductCardProps {
  shopSlug: string;
  product: Product;
  bestseller?: boolean;
  simpleQty: number;
  onAddSimple: (product: Product, sourceEl?: HTMLElement | null) => void;
  onSetSimpleQty: (productId: string, qty: number) => void;
  onOpenOptions: (product: Product) => void;
  onAddToBox: (product: Product, sourceEl?: HTMLElement | null) => void;
  box?: BoxDefinition;
  boxQty?: number;
  onRemoveFromBox?: (product: Product) => void;
  /** Two-per-row phone layout (sample storefronts): smaller picture, fewer tags, button under the price. */
  compact?: boolean;
}

/**
 * Editorial menu item card with copperplate/cutout visual, tabular price, and tactile controls.
 */
export function ProductCard({
  shopSlug,
  product,
  bestseller = false,
  simpleQty,
  onAddSimple,
  onSetSimpleQty,
  onOpenOptions,
  onAddToBox,
  box,
  boxQty = 0,
  onRemoveFromBox,
  compact = false,
}: ProductCardProps) {
  const qtyBump = useBump(simpleQty);
  const [boxTaps, setBoxTaps] = useState(0);
  const egglessOption = hasEgglessOption(product);
  const boxed = product.orderStyle === 'box' && box !== undefined;
  const priceText =
    product.orderStyle === 'enquiry'
      ? `From ${formatInr(product.pricePaise)}`
      : formatInr(product.pricePaise);
  const baseUnitText = boxed ? `${product.unit} · Boxes of ${boxSizesText(box)}` : product.unit;
  // Compact cards move the notice tag into the unit line, so the tags fit on a narrow card.
  const unitText =
    compact && product.leadHours > 24 ? `${baseUnitText} · ${product.leadHours}h notice` : baseUnitText;

  const findVisual = (target: EventTarget & HTMLElement) =>
    target.closest('article')?.querySelector<HTMLElement>('[data-product-visual]') ?? null;

  return (
    <article
      data-menu-card={product.id}
      data-compact={compact ? '' : undefined}
      className={`atelier-card-hover group flex min-w-0 flex-col justify-between rounded-[var(--radius-card)] border border-ink/12 bg-cream hover:border-ink/35 hover:shadow-[var(--shadow-warm)] ${
        compact ? 'p-2.5' : 'p-4'
      }`}
    >
      <div>
        <div className="relative">
          <ProductVisual
            productId={product.id}
            name={product.name}
            shape={product.shape}
            bg={product.bg}
            image={product.image}
            className={compact ? 'h-28 w-full overflow-hidden' : 'h-40 w-full overflow-hidden'}
            imageClassName="transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]"
          />
          {bestseller && (
            <span
              data-testid="bestseller-badge"
              className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-[var(--radius-tile)] bg-ink px-2.5 py-1 text-[11px] font-semibold tracking-[0.04em] text-cream"
            >
              <Star className="h-3 w-3 fill-primary text-primary" aria-hidden="true" />
              Bestseller
            </span>
          )}
        </div>

        <div className={`flex flex-wrap items-center gap-1.5 ${compact ? 'mt-2.5' : 'mt-3.5'}`}>
          <DietMark product={product} />
          {!(compact && egglessOption) && (
            <span
              className={`rounded-[var(--radius-tile)] px-2 py-0.5 text-[11px] font-medium ${
                product.eggless ? 'bg-success/12 text-success-ink' : 'bg-butter text-ink/80'
              }`}
            >
              {product.eggless ? 'Eggless' : 'Contains egg'}
            </span>
          )}
          {egglessOption && (
            <span className="rounded-[var(--radius-tile)] border border-success/30 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-ink/85">
              Eggless option
            </span>
          )}
          {!compact && product.leadHours > 24 && (
            <span className="rounded-[var(--radius-tile)] bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent-ink">
              {product.leadHours}h notice
            </span>
          )}
        </div>

        <h3
          className={`font-heading mt-2 font-semibold leading-snug text-ink ${compact ? 'text-[15px]' : 'mt-2.5 text-lg'}`}
        >
          {product.name}
        </h3>
        <p className={`mt-1 text-ink/75 ${compact ? 'line-clamp-2 text-xs leading-snug' : 'text-sm leading-relaxed'}`}>
          {product.tagline}
        </p>

        {product.allergens && product.allergens.length > 0 && (
          <p className="mt-2 text-[11px] text-ink/70">
            Contains: {product.allergens.join(', ')}
          </p>
        )}
      </div>

      <div
        className={
          compact
            ? 'mt-3 flex flex-col items-stretch gap-2 border-t border-ink/10 pt-2.5 [&>a]:justify-center [&>button]:justify-center [&>div]:justify-between'
            : 'mt-4 flex items-center justify-between gap-3 border-t border-ink/10 pt-3.5'
        }
      >
        <div>
          <p className="text-base font-bold tabular-nums text-ink">{priceText}</p>
          <p className="text-[11px] text-ink/70">{unitText}</p>
        </div>

        {product.orderStyle === 'simple' && simpleQty > 0 ? (
          <div
            className={`inline-flex items-center gap-2 rounded-[var(--radius-button)] border border-ink/20 bg-primary/50 px-1.5 py-1 ${
              qtyBump > 0 ? 'motion-pop' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => onSetSimpleQty(product.id, simpleQty - 1)}
              aria-label="Decrease quantity"
              className="hit-area inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-tile)] bg-cream text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span
              key={qtyBump}
              className={`inline-block min-w-4 text-center text-xs font-bold tabular-nums text-ink ${qtyBump > 0 ? 'motion-pop' : ''}`}
            >
              {simpleQty}
            </span>
            <button
              type="button"
              onClick={() => onSetSimpleQty(product.id, simpleQty + 1)}
              aria-label="Increase quantity"
              className="hit-area inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-tile)] bg-cream text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : product.orderStyle === 'simple' ? (
          <button
            type="button"
            onClick={(e) => onAddSimple(product, findVisual(e.currentTarget))}
            className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-button)] bg-ink px-4 py-2 text-xs font-semibold text-cream transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        ) : product.orderStyle === 'options' ? (
          <button
            type="button"
            onClick={() => onOpenOptions(product)}
            className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-button)] bg-ink px-4 py-2 text-xs font-semibold text-cream transition-opacity hover:opacity-90"
          >
            <span>Choose</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : product.orderStyle === 'box' && !box ? (
          <span className="text-xs font-medium text-ink/55">Unavailable for box</span>
        ) : product.orderStyle === 'box' && boxQty > 0 ? (
          <div className="inline-flex items-center gap-2 rounded-[var(--radius-button)] border border-ink/20 bg-primary/50 px-1.5 py-1">
            <button
              type="button"
              onClick={() => onRemoveFromBox?.(product)}
              aria-label={`Take one ${product.name} out`}
              className="hit-area inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-tile)] bg-cream text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span
              key={boxTaps}
              data-testid="box-count"
              className={`inline-block min-w-4 text-center text-xs font-bold tabular-nums text-ink ${boxTaps > 0 ? 'motion-pop' : ''}`}
            >
              {boxQty}
            </span>
            <button
              type="button"
              onClick={(e) => {
                setBoxTaps((n) => n + 1);
                onAddToBox(product, findVisual(e.currentTarget));
              }}
              aria-label={`Add one more ${product.name}`}
              className="hit-area inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-tile)] bg-cream text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : product.orderStyle === 'box' ? (
          <button
            type="button"
            onClick={(e) => {
              setBoxTaps((n) => n + 1);
              onAddToBox(product, findVisual(e.currentTarget));
            }}
            className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-button)] bg-ink px-4 py-2 text-xs font-semibold text-cream transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add to box</span>
          </button>
        ) : (
          <Link
            href={`/s/${shopSlug}/custom`}
            className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-button)] border border-ink/25 bg-butter/70 px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-butter"
          >
            <span>Enquire</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
}
