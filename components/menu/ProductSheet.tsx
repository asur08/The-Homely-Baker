'use client';

import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { formatInr } from '@/lib/format';
import { calculateOptionLineUnitPaise } from '@/lib/pricing';
import type { OptionGroup, Product } from '@/lib/types';
import { ProductVisual } from '@/components/ui/ProductVisual';
import { OptionGroupField } from '@/components/menu/OptionGroupField';
import { SwipeSheet } from '@/components/ui/SwipeSheet';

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
 * Swipeable mobile bottom sheet & desktop dialog for item options, cake plaque preview, and photo upload.
 */
export function ProductSheet({ shopSlug, product, onClose, onConfirm }: ProductSheetProps) {
  const [choices, setChoices] = useState<Record<string, string | boolean>>({});
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setChoices(buildInitialChoices(product));
    setQty(1);
    setError(null);
  }, [product]);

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

  const plaqueText =
    textGroup && typeof choices[textGroup.id] === 'string' ? (choices[textGroup.id] as string) : '';

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!product) return;
    try {
      calculateOptionLineUnitPaise(product, choices);
      setError(null);
      onConfirm(product, choices, qty);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please complete required options');
    }
  };

  return (
    <SwipeSheet
      open={product !== null}
      onClose={onClose}
      titleId="product-sheet-title"
      title={product?.name ?? ''}
      subtitle={product?.tagline}
      closeLabel="Close options"
      footer={
        product ? (
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 rounded-[var(--radius-button)] border border-ink/20 bg-cream">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-tile)] hover:bg-butter"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="min-w-5 text-center text-sm font-bold tabular-nums text-ink">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(10, q + 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-tile)] hover:bg-butter"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="submit"
              form="product-sheet-form"
              className="min-h-11 flex-1 rounded-[var(--radius-button)] bg-ink px-5 py-3 text-sm font-semibold tabular-nums text-cream transition-opacity hover:opacity-90"
            >
              Add to basket · {formatInr(unitPaise * qty)}
            </button>
          </div>
        ) : null
      }
    >
      {product && (
        <form id="product-sheet-form" data-lenis-prevent onSubmit={handleSubmit} className="space-y-5">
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
                className="pointer-events-none absolute inset-x-6 bottom-3 z-20 mx-auto max-w-[80%] truncate rounded-[var(--radius-tile)] border border-ink/20 bg-ink/90 px-3 py-1 text-center font-display text-xs font-medium text-cream shadow-sm"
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
        </form>
      )}
    </SwipeSheet>
  );
}
