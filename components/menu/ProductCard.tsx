'use client';

import { useT } from '@/components/i18n/LanguageProvider';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Minus, Plus, Star } from 'lucide-react';
import { formatInr } from '@/lib/format';
import { hasEgglessOption } from '@/lib/pricing';
import type { BoxDefinition, Product } from '@/lib/types';
import { boxSizesText, lowestBoxPricePaise } from '@/lib/box-sizes';
import { ProductVisual } from '@/components/ui/ProductVisual';
import { DietMark } from '@/components/ui/DietMark';
import { useBump } from '@/lib/anim/use-bump';

interface ProductCardProps {
  shopSlug: string;
  product: Product;
  /** One of the shop's top sellers lately (see lib/bestsellers.ts). */
  bestseller?: boolean;
  simpleQty: number;
  onAddSimple: (product: Product, sourceEl?: HTMLElement | null) => void;
  onSetSimpleQty: (productId: string, qty: number) => void;
  onOpenOptions: (product: Product) => void;
  onAddToBox: (product: Product, sourceEl?: HTMLElement | null) => void;
  /** Box items: the box they come in, so the card shows the box price, not a piece price. */
  box?: BoxDefinition;
  /** How many of this item are in the box being filled. */
  boxQty?: number;
  onRemoveFromBox?: (product: Product) => void;
}

/**
 * Menu product card rendering ShapePlaceholder, dietary/lead-time pills, and order-style CTA.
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
}: ProductCardProps) {
  const t = useT();
  // "Added" bounces: the quantity pops each time it goes up; the box button's plus pops per tap.
  const qtyBump = useBump(simpleQty);
  const [boxTaps, setBoxTaps] = useState(0);
  const egglessOption = hasEgglessOption(product);
  const boxed = product.orderStyle === 'box' && box !== undefined;
  const priceText = boxed
    ? `from ${formatInr(lowestBoxPricePaise(box))}`
    : product.orderStyle === 'enquiry'
      ? `From ${formatInr(product.pricePaise)}`
      : formatInr(product.pricePaise);
  const unitText = boxed ? `Boxes of ${boxSizesText(box)}` : product.unit;

  const findVisual = (target: EventTarget & HTMLElement) =>
    target.closest('article')?.querySelector<HTMLElement>('[data-product-visual]') ?? null;

  return (
    <article
      data-menu-card={product.id}
      className="group flex flex-col justify-between rounded-[var(--radius-card)] border border-ink/10 bg-cream p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-warm)]"
    >
      <div>
        <div className="relative">
          <ProductVisual
            productId={product.id}
            name={product.name}
            shape={product.shape}
            bg={product.bg}
            image={product.image}
            className="h-40 w-full overflow-hidden"
            imageClassName="transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3"
          />
          {bestseller && (
            <span
              data-testid="bestseller-badge"
              className="absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-cream shadow-sm"
            >
              <Star className="h-3 w-3 fill-primary text-primary" aria-hidden="true" />
              {t('bestseller')}
            </span>
          )}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <DietMark product={product} />
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              product.eggless ? 'bg-success/15 text-success-ink' : 'bg-butter text-ink/80'
            }`}
          >
            {product.eggless ? t('eggless') : t('containsEgg')}
          </span>
          {egglessOption && (
            <span className="rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-[11px] font-semibold text-ink/80">
              {t('egglessOption')}
            </span>
          )}
          {product.leadHours > 24 && (
            <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-semibold text-accent-ink">
              {product.leadHours}h notice
            </span>
          )}
        </div>

        <h3 className="mt-2.5 font-heading text-base font-semibold leading-snug text-ink sm:text-lg">
          {product.name}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-ink/75">{product.tagline}</p>

        {product.allergens && product.allergens.length > 0 && (
          <p className="mt-2 text-[11px] text-ink/75">
            Contains: {product.allergens.join(', ')}
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-ink/10 pt-3.5">
        <div>
          <p className="text-base font-bold text-ink">{priceText}</p>
          <p className="text-[11px] text-ink/75">{unitText}</p>
        </div>

        {product.orderStyle === 'simple' && simpleQty > 0 ? (
          <div
            className={`inline-flex items-center gap-2 rounded-full border border-ink/20 bg-primary/60 px-2 py-1 ${
              qtyBump > 0 ? 'motion-pop' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => onSetSimpleQty(product.id, simpleQty - 1)}
              aria-label="Decrease quantity"
              className="hit-area inline-flex h-7 w-7 items-center justify-center rounded-full bg-cream text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span
              key={qtyBump}
              className={`inline-block min-w-4 text-center text-xs font-bold text-ink ${qtyBump > 0 ? 'motion-pop' : ''}`}
            >
              {simpleQty}
            </span>
            <button
              type="button"
              onClick={() => onSetSimpleQty(product.id, simpleQty + 1)}
              aria-label="Increase quantity"
              className="hit-area inline-flex h-7 w-7 items-center justify-center rounded-full bg-cream text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : product.orderStyle === 'simple' ? (
          <button
            type="button"
            onClick={(e) => onAddSimple(product, findVisual(e.currentTarget))}
            className="inline-flex items-center gap-1 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream transition-transform duration-150 hover:-translate-y-0.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t('add')}</span>
          </button>
        ) : product.orderStyle === 'options' ? (
          <button
            type="button"
            onClick={() => onOpenOptions(product)}
            className="inline-flex items-center gap-1 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream transition-transform duration-150 hover:-translate-y-0.5"
          >
            <span>{t('choose')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : product.orderStyle === 'box' && boxQty > 0 ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-ink/20 bg-primary/60 px-2 py-1">
            <button
              type="button"
              onClick={() => onRemoveFromBox?.(product)}
              aria-label={`Take one ${product.name} out`}
              className="hit-area inline-flex h-7 w-7 items-center justify-center rounded-full bg-cream text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span key={boxTaps} data-testid="box-count" className={`inline-block min-w-4 text-center text-xs font-bold text-ink ${boxTaps > 0 ? 'motion-pop' : ''}`}>
              {boxQty}
            </span>
            <button
              type="button"
              onClick={(e) => {
                setBoxTaps((n) => n + 1);
                onAddToBox(product, findVisual(e.currentTarget));
              }}
              aria-label={`Add one more ${product.name}`}
              className="hit-area inline-flex h-7 w-7 items-center justify-center rounded-full bg-cream text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : product.orderStyle === 'box' ? (
          <button
            type="button"
            onClick={(e) => {
              setBoxTaps((n) => n + 1);
              onAddToBox(product, findVisual(e.currentTarget));
            }}
            className="inline-flex items-center gap-1 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream transition-transform duration-150 hover:-translate-y-0.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t('addToBox')}</span>
          </button>
        ) : (
          <Link
            href={`/s/${shopSlug}/custom`}
            className="inline-flex items-center gap-1 rounded-full border border-ink/25 bg-butter/70 px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-butter"
          >
            <span>{t('enquire')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </article>
  );
}
