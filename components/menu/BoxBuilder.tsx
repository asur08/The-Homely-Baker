'use client';

import { useState } from 'react';
import { ChevronDown, Sparkles, Trash2, Wand2, X } from 'lucide-react';
import { formatInr } from '@/lib/format';
import type { OpenBoxState } from '@/lib/tray-store';
import type { BoxDefinition, Product } from '@/lib/types';
import { ProductVisual } from '@/components/ui/ProductVisual';

interface BoxBuilderProps {
  boxes: BoxDefinition[];
  products: Product[];
  openBox: OpenBoxState | null;
  selectedBoxId: string;
  selectedSize: number;
  inFlightSlots?: number[];
  onSelectBoxSize: (boxId: string, size: number) => void;
  onAddToBox: (productId: string, boxId: string, size: number) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onFillBoxWith: (productId: string, boxId: string, size: number) => void;
  onFillAssortment?: (boxId: string, size: number) => void;
  onCommitBox: (pricePaise: number) => void;
  onDiscardBox: () => void;
}

/**
 * Left-docked tactile open pastry box canvas with compartment wells, quick flavour tray, and assortment auto-fill.
 */
export function BoxBuilder({
  boxes,
  products,
  openBox,
  selectedBoxId,
  selectedSize,
  inFlightSlots = [],
  onSelectBoxSize,
  onAddToBox,
  onRemoveSlot,
  onFillBoxWith,
  onFillAssortment,
  onCommitBox,
  onDiscardBox,
}: BoxBuilderProps) {
  const [quickListOpen, setQuickListOpen] = useState(true);

  const activeBoxDef =
    boxes.find((b) => b.id === (openBox?.boxId ?? selectedBoxId)) ?? boxes[0];

  if (!activeBoxDef) return null;

  const activeSize = openBox?.boxId === activeBoxDef.id ? openBox.size : selectedSize;
  const sizeOption =
    activeBoxDef.sizes.find((s) => s.size === activeSize) ?? activeBoxDef.sizes[0];

  const slots: (string | null)[] =
    openBox && openBox.boxId === activeBoxDef.id
      ? openBox.slots
      : Array.from({ length: sizeOption.size }, () => null);

  const filledCount = slots.filter((s) => s !== null).length;
  const remaining = slots.length - filledCount;
  const productMap = new Map(products.map((p) => [p.id, p]));
  const boxProducts = products.filter(
    (p) => p.orderStyle === 'box' && p.boxGroup === activeBoxDef.group,
  );
  const slotShapeClass = activeBoxDef.slotShape === 'circle' ? 'rounded-full' : 'rounded-2xl';
  const gridColsClass =
    sizeOption.size <= 4
      ? 'grid-cols-2 max-w-[200px]'
      : sizeOption.size <= 6
        ? 'grid-cols-3 max-w-[260px]'
        : 'grid-cols-4 max-w-[320px]';

  return (
    <section
      data-testid="box-builder"
      className={`overflow-hidden rounded-[26px] border-2 bg-cream shadow-[var(--shadow-warm)] transition-colors duration-300 ${
        remaining === 0 ? 'border-accent' : 'border-ink/20'
      }`}
    >
      {/* Top folded box-lid header */}
      <div className="border-b border-ink/10 bg-primary/55 px-4 py-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-accent-ink uppercase">
              <Sparkles className="h-3 w-3" />
              <span>{activeBoxDef.name}</span>
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold leading-tight text-ink sm:text-xl">
              {sizeOption.size}-item box builder
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-cream px-2.5 py-1 text-xs font-bold text-ink shadow-xs">
              {filledCount} of {slots.length}
            </span>
            {openBox && (
              <button
                type="button"
                onClick={onDiscardBox}
                aria-label="Discard box in progress"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-ink/15 bg-cream text-ink/75 hover:text-accent"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {boxes.length > 1 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {boxes.map((box) => (
              <button
                key={box.id}
                type="button"
                onClick={() => onSelectBoxSize(box.id, box.sizes[0].size)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  box.id === activeBoxDef.id
                    ? 'bg-ink text-cream'
                    : 'border border-ink/15 bg-cream text-ink hover:bg-butter'
                }`}
              >
                {box.name}
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {activeBoxDef.sizes.map((opt) => {
            const isCurrent = opt.size === sizeOption.size;
            return (
              <button
                key={opt.size}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => onSelectBoxSize(activeBoxDef.id, opt.size)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-all ${
                  isCurrent
                    ? 'border-ink bg-ink text-cream shadow-xs'
                    : 'border-ink/20 bg-cream text-ink hover:bg-butter'
                }`}
              >
                Box of {opt.size} · {formatInr(opt.pricePaise)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tactile open pastry tray interior */}
      <div className="p-4">
        <div className="rounded-[20px] border border-ink/15 bg-butter/45 p-3.5 shadow-inner">
          <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px] text-ink/70">
            <span>Tap items on the right to roll them in</span>
            {onFillAssortment && remaining > 0 && boxProducts.length > 1 && (
              <button
                type="button"
                onClick={() => onFillAssortment(activeBoxDef.id, sizeOption.size)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-cream px-2.5 py-0.5 font-semibold text-accent shadow-xs transition-colors hover:bg-ink hover:text-cream"
              >
                <Wand2 className="h-3 w-3" />
                <span>Chef&apos;s mix</span>
              </button>
            )}
          </div>

          <div
            data-testid="slot-grid"
            data-slot-shape={activeBoxDef.slotShape}
            className={`mx-auto grid gap-2.5 ${gridColsClass}`}
          >
            {(() => {
              const firstEmptyIdx = slots.findIndex((s) => s === null);
              return slots.map((productId, idx) => {
                const isReceiving = inFlightSlots.includes(idx);
                const item = productId && !isReceiving ? productMap.get(productId) : null;

                if (!item) {
                  return (
                    <div
                      key={idx}
                      data-box-slot-index={idx}
                      data-tray-slot-empty={idx === firstEmptyIdx ? 'true' : undefined}
                      data-slot-receiving={isReceiving ? 'true' : undefined}
                      className={`mx-auto flex aspect-square w-full max-w-[68px] items-center justify-center border border-dashed bg-cream/75 text-center text-[11px] font-semibold shadow-inner transition-all ${slotShapeClass} ${
                        isReceiving
                          ? 'scale-105 border-accent bg-primary/40 text-accent'
                          : 'border-ink/25 text-ink/45'
                      }`}
                    >
                      {idx + 1}
                    </div>
                  );
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    data-box-slot-index={idx}
                    onClick={() => onRemoveSlot(idx)}
                    aria-label={`Remove ${item.name} from slot ${idx + 1}`}
                    style={{ backgroundColor: item.bg }}
                    className={`group relative mx-auto flex aspect-square w-full max-w-[68px] items-center justify-center overflow-hidden border border-ink/20 p-1 text-center text-[11px] font-semibold text-ink shadow-xs transition-transform hover:scale-95 ${slotShapeClass}`}
                  >
                    {item.image ? (
                      <ProductVisual
                        name={item.name}
                        shape={item.shape}
                        bg="transparent"
                        image={item.image}
                        withShadow={false}
                        className="h-full w-full p-0"
                      />
                    ) : (
                      <span className="line-clamp-2 leading-tight">{item.name}</span>
                    )}
                    <span className="absolute top-0.5 right-0.5 z-20 inline-flex h-4 w-4 items-center justify-center rounded-full bg-ink text-cream opacity-85 transition-opacity group-hover:opacity-100">
                      <X className="h-2.5 w-2.5" />
                    </span>
                  </button>
                );
              });
            })()}
          </div>
        </div>

        {/* Collapsible quick flavour fill controls */}
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setQuickListOpen((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl px-1.5 py-1 text-left text-[11px] font-semibold text-ink/70 hover:text-ink"
          >
            <span>Quick-pick box flavours ({boxProducts.length})</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${quickListOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {quickListOpen && (
            <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {boxProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-ink/10 bg-butter/30 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">{product.name}</p>
                    <p className="text-[10px] text-ink/75">
                      {product.eggless ? 'Eggless' : 'Contains egg'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onAddToBox(product.id, activeBoxDef.id, sizeOption.size)}
                      className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-ink hover:bg-ink hover:text-cream"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => onFillBoxWith(product.id, activeBoxDef.id, sizeOption.size)}
                      className="rounded-full border border-ink/20 bg-cream px-2 py-0.5 text-[10px] font-medium text-ink hover:bg-butter"
                    >
                      Fill box with this
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Status & commit footer */}
        <div className="mt-4 space-y-2 border-t border-ink/10 pt-3">
          <p className="text-center text-xs font-medium text-ink/75">
            {remaining > 0
              ? `Pick ${remaining} more ${remaining === 1 ? 'item' : 'items'} to complete your box.`
              : 'Box is packed and ready to add to your tray.'}
          </p>

          <button
            type="button"
            disabled={remaining > 0}
            onClick={() => onCommitBox(sizeOption.pricePaise)}
            className={`w-full rounded-full px-4 py-2.5 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
              remaining === 0
                ? 'bg-accent text-cream shadow-[var(--shadow-warm)] hover:-translate-y-0.5'
                : 'bg-ink text-cream'
            }`}
          >
            Add box to tray · {formatInr(sizeOption.pricePaise)}
          </button>
        </div>
      </div>
    </section>
  );
}
