'use client';

import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { formatInr } from '@/lib/format';
import { calculateOptionLineUnitPaise } from '@/lib/pricing';
import type { OptionGroup, Product } from '@/lib/types';
import { ProductVisual } from '@/components/ui/ProductVisual';
import { OptionGroupField } from '@/components/menu/OptionGroupField';
import { usePageScrollLock } from '@/components/site/SmoothScrollProvider';

interface ProductSheetProps {
  shopSlug: string;
  product: Product | null;
  onClose: () => void;
  onConfirm: (product: Product, choices: Record<string, string | boolean>, qty: number) => void;
}

function buildInitialChoices(product: Product): Record<string, string | boolean> {
  const initial: Record<string, string | boolean> = {};
  for (const group of product.options ?? []) {
    if (group.type === 'single' && group.required && group.choices.length > 0) {
      initial[group.id] = group.choices[0].id;
    } else if (group.type === 'toggle') {
      initial[group.id] = false;
    }
  }
  return initial;
}

/**
 * Accessible options modal sheet with live price calculation, cake plaque preview, and photo upload.
 */
export function ProductSheet({ shopSlug, product, onClose, onConfirm }: ProductSheetProps) {
  const [choices, setChoices] = useState<Record<string, string | boolean>>({});
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  usePageScrollLock(product !== null);

  useEffect(() => {
    if (!product) return;
    setChoices(buildInitialChoices(product));
    setQty(1);
    setError(null);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  const textGroup = useMemo(
    () => product?.options?.find((g): g is Extract<OptionGroup, { type: 'text' }> => g.type === 'text'),
    [product],
  );

  const unitPaise = useMemo(() => {
    if (!product) return 0;
    try {
      return calculateOptionLineUnitPaise(product, choices);
    } catch {
      return product.pricePaise;
    }
  }, [product, choices]);

  if (!product) return null;

  const plaqueText =
    textGroup && typeof choices[textGroup.id] === 'string' ? (choices[textGroup.id] as string) : '';

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    try {
      calculateOptionLineUnitPaise(product, choices);
      setError(null);
      onConfirm(product, choices, qty);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please complete required options');
    }
  };

  return (
    <div
      className="motion-scrim fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-sheet-title"
        data-lenis-prevent
        className="motion-sheet flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[var(--radius-modal)] border border-ink/15 bg-cream shadow-[var(--shadow-warm)] sm:rounded-[var(--radius-modal)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-ink/10 px-5 py-4 sm:px-6">
          <div>
            <h2 id="product-sheet-title" className="font-display text-2xl font-semibold text-ink">
              {product.name}
            </h2>
            <p className="mt-1 text-sm text-ink/75">{product.tagline}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close options"
            className="hit-area inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-butter"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
            <div className="relative">
              <ProductVisual
                productId={product.id}
                name={product.name}
                shape={product.shape}
                bg={product.bg}
                image={product.image}
                className="h-36 w-full"
              />
              {textGroup && (
                <div
                  data-testid="cake-plaque-preview"
                  className="pointer-events-none absolute inset-x-6 bottom-3 z-20 mx-auto max-w-[80%] truncate rounded-full border border-ink/20 bg-ink/90 px-3 py-1 text-center font-display text-xs font-medium text-cream shadow-sm"
                >
                  {plaqueText.trim() ? plaqueText : 'Your plaque message'}
                </div>
              )}
            </div>

            {(product.options ?? []).map((group) => (
              <OptionGroupField
                key={group.id}
                shopSlug={shopSlug}
                group={group}
                value={choices[group.id]}
                onChange={(val) => setChoices((prev) => ({ ...prev, [group.id]: val }))}
                onError={setError}
              />
            ))}

            {error && <p className="text-xs font-medium text-accent">{error}</p>}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-ink/10 bg-cream px-5 py-4 sm:px-6">
            <div className="inline-flex items-center gap-1 rounded-full border border-ink/20">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-butter"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-5 text-center text-sm font-bold text-ink">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(10, q + 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-butter"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="submit"
              className="min-h-11 flex-1 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream transition-transform duration-150 hover:-translate-y-0.5"
            >
              Add to basket · {formatInr(unitPaise * qty)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
