'use client';

import { useEffect, useMemo, useState } from 'react';
import { ImagePlus, Minus, Plus, X } from 'lucide-react';
import { formatInr } from '@/lib/format';
import { calculateOptionLineUnitPaise } from '@/lib/pricing';
import type { OptionGroup, Product } from '@/lib/types';
import { ShapePlaceholder } from '@/components/ui/ShapePlaceholder';

interface ProductSheetProps {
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

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

/**
 * Accessible options modal sheet with live price calculation, cake plaque preview, and photo upload.
 */
export function ProductSheet({ product, onClose, onConfirm }: ProductSheetProps) {
  const [choices, setChoices] = useState<Record<string, string | boolean>>({});
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);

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

  const plaqueText = textGroup && typeof choices[textGroup.id] === 'string' ? (choices[textGroup.id] as string) : '';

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
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-sheet-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[var(--radius-modal)] border border-ink/15 bg-cream p-5 shadow-[var(--shadow-warm)] sm:rounded-[var(--radius-modal)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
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
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-butter"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mt-4">
          <ShapePlaceholder shape={product.shape} bg={product.bg} label={product.name} className="h-36 w-full" />
          {textGroup && (
            <div
              data-testid="cake-plaque-preview"
              className="pointer-events-none absolute inset-x-6 bottom-3 mx-auto max-w-[80%] truncate rounded-full border border-ink/20 bg-ink/90 px-3 py-1 text-center font-display text-xs font-medium text-cream shadow-sm"
            >
              {plaqueText.trim() ? plaqueText : 'Your plaque message'}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {(product.options ?? []).map((group) => (
            <div key={group.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor={`opt-${group.id}`} className="text-sm font-semibold text-ink">
                  {group.label}
                </label>
                {group.type === 'text' && (
                  <span className="text-xs text-ink/60">
                    {plaqueText.length}/{group.maxLength}
                  </span>
                )}
              </div>

              {group.type === 'single' && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.choices.map((choice) => {
                    const selected = choices[group.id] === choice.id;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setChoices((prev) => ({ ...prev, [group.id]: choice.id }))}
                        className={`flex items-center justify-between rounded-[var(--radius-tile)] border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                          selected
                            ? 'border-ink bg-primary/70 text-ink'
                            : 'border-ink/15 bg-cream text-ink/80 hover:bg-butter/50'
                        }`}
                      >
                        <span>{choice.label}</span>
                        <span className="font-semibold">
                          {choice.priceDeltaPaise === 0
                            ? 'Included'
                            : `+${formatInr(choice.priceDeltaPaise)}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {group.type === 'toggle' && (
                <label className="flex cursor-pointer items-center justify-between rounded-[var(--radius-tile)] border border-ink/15 bg-butter/35 px-3.5 py-2.5 text-xs font-medium text-ink">
                  <span className="flex items-center gap-2.5">
                    <input
                      id={`opt-${group.id}`}
                      type="checkbox"
                      checked={Boolean(choices[group.id])}
                      onChange={(e) =>
                        setChoices((prev) => ({ ...prev, [group.id]: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[var(--c-accent)]"
                    />
                    <span>{group.label}</span>
                  </span>
                  <span className="font-semibold">+{formatInr(group.priceDeltaPaise)}</span>
                </label>
              )}

              {group.type === 'text' && (
                <input
                  id={`opt-${group.id}`}
                  type="text"
                  maxLength={group.maxLength}
                  value={typeof choices[group.id] === 'string' ? (choices[group.id] as string) : ''}
                  onChange={(e) => setChoices((prev) => ({ ...prev, [group.id]: e.target.value }))}
                  placeholder="Write a short celebration message"
                  className="w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3.5 py-2 text-sm text-ink placeholder:text-ink/45 focus:border-accent focus:outline-none"
                />
              )}

              {group.type === 'photo' && (
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/20 bg-butter/60 px-3.5 py-2 text-xs font-semibold text-ink hover:bg-butter">
                    <ImagePlus className="h-3.5 w-3.5 text-accent" />
                    <span>Upload reference photo</span>
                    <input
                      id={`opt-${group.id}`}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await readFileAsDataUrl(file);
                        setChoices((prev) => ({ ...prev, [group.id]: dataUrl }));
                      }}
                    />
                  </label>
                  {typeof choices[group.id] === 'string' && (choices[group.id] as string) && (
                    <div className="flex items-center gap-2 text-xs text-success">
                      <span>Photo attached</span>
                      <button
                        type="button"
                        onClick={() => setChoices((prev) => ({ ...prev, [group.id]: '' }))}
                        className="underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {error && <p className="text-xs font-medium text-accent">{error}</p>}

          <div className="flex items-center justify-between gap-3 border-t border-ink/10 pt-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-2.5 py-1">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-butter"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-5 text-center text-sm font-bold text-ink">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(10, q + 1))}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-butter"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="submit"
              className="flex-1 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream transition-transform duration-150 hover:-translate-y-0.5"
            >
              Add to tray · {formatInr(unitPaise * qty)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
