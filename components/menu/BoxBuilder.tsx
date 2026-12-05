'use client';

import { Sparkles, Trash2, X } from 'lucide-react';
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
  onSelectBoxSize: (boxId: string, size: number) => void;
  onAddToBox: (productId: string, boxId: string, size: number) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onFillBoxWith: (productId: string, boxId: string, size: number) => void;
  onCommitBox: (pricePaise: number) => void;
  onDiscardBox: () => void;
}

/**
 * Interactive assortment box builder with size selector, SlotGrid, and fill-all shortcut.
 */
export function BoxBuilder({
  boxes,
  products,
  openBox,
  selectedBoxId,
  selectedSize,
  onSelectBoxSize,
  onAddToBox,
  onRemoveSlot,
  onFillBoxWith,
  onCommitBox,
  onDiscardBox,
}: BoxBuilderProps) {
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
  const slotShapeClass = activeBoxDef.slotShape === 'circle' ? 'rounded-full' : 'rounded-xl';

  return (
    <section
      data-testid="box-builder"
      className="rounded-[var(--radius-card)] border border-ink/15 bg-butter/40 p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-accent uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{activeBoxDef.name}</span>
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold text-ink sm:text-2xl">
            {sizeOption.size}-item box builder
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-cream px-3 py-1 text-xs font-bold text-ink">
            {filledCount} of {slots.length}
          </span>
          {openBox && (
            <button
              type="button"
              onClick={onDiscardBox}
              aria-label="Discard box in progress"
              className="inline-flex items-center gap-1 rounded-full border border-ink/15 bg-cream px-2.5 py-1 text-xs font-medium text-ink/75 hover:text-accent"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Discard</span>
            </button>
          )}
        </div>
      </div>

      {boxes.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {boxes.map((box) => (
            <button
              key={box.id}
              type="button"
              onClick={() => onSelectBoxSize(box.id, box.sizes[0].size)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                box.id === activeBoxDef.id
                  ? 'bg-ink text-cream'
                  : 'border border-ink/15 bg-cream text-ink hover:bg-primary/50'
              }`}
            >
              {box.name}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {activeBoxDef.sizes.map((opt) => {
          const isCurrent = opt.size === sizeOption.size;
          return (
            <button
              key={opt.size}
              type="button"
              aria-pressed={isCurrent}
              onClick={() => onSelectBoxSize(activeBoxDef.id, opt.size)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isCurrent
                  ? 'border-ink bg-ink text-cream'
                  : 'border-ink/20 bg-cream text-ink hover:bg-primary/60'
              }`}
            >
              {opt.label} · {formatInr(opt.pricePaise)}
            </button>
          );
        })}
      </div>

      <div
        data-testid="slot-grid"
        data-slot-shape={activeBoxDef.slotShape}
        className="mt-4 grid grid-cols-4 gap-2.5 sm:grid-cols-6"
      >
        {(() => {
          const firstEmptyIdx = slots.findIndex((s) => s === null);
          return slots.map((productId, idx) => {
            const item = productId ? productMap.get(productId) : null;
            if (!item) {
              return (
                <div
                  key={idx}
                  data-tray-slot-empty={idx === firstEmptyIdx ? 'true' : undefined}
                  className={`mx-auto flex aspect-square h-14 w-14 items-center justify-center border border-dashed border-ink/25 bg-cream/70 px-1 text-center text-[11px] font-medium text-ink/50 ${slotShapeClass}`}
                >
                  {idx + 1}
                </div>
              );
            }
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onRemoveSlot(idx)}
                aria-label={`Remove ${item.name} from slot ${idx + 1}`}
                style={{ backgroundColor: item.bg }}
                className={`group relative mx-auto flex aspect-square h-14 w-14 items-center justify-center overflow-hidden border border-ink/20 p-1 text-center text-[11px] font-semibold text-ink transition-transform hover:scale-95 ${slotShapeClass}`}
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
                <span className="absolute top-0.5 right-0.5 z-20 inline-flex h-4 w-4 items-center justify-center rounded-full bg-ink text-cream">
                  <X className="h-2.5 w-2.5" />
                </span>
              </button>
            );
          });
        })()}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {boxProducts.map((product) => (
          <div
            key={product.id}
            className="flex items-center justify-between gap-2 rounded-[var(--radius-tile)] border border-ink/10 bg-cream px-3 py-2"
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ink">{product.name}</p>
              <p className="text-[11px] text-ink/60">
                {product.eggless ? 'Eggless' : 'Contains egg'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAddToBox(product.id, activeBoxDef.id, sizeOption.size)}
                className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-ink hover:text-cream"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => onFillBoxWith(product.id, activeBoxDef.id, sizeOption.size)}
                className="rounded-full border border-ink/20 px-2.5 py-1 text-[11px] font-medium text-ink hover:bg-butter"
              >
                Fill box with this
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-4">
        <p className="text-xs font-medium text-ink/75">
          {remaining > 0
            ? `Pick ${remaining} more ${remaining === 1 ? 'item' : 'items'} to complete your box.`
            : 'Box is full and ready to add to your tray.'}
        </p>

        <button
          type="button"
          disabled={remaining > 0}
          onClick={() => onCommitBox(sizeOption.pricePaise)}
          className="rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-cream transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
        >
          Add box to tray · {formatInr(sizeOption.pricePaise)}
        </button>
      </div>
    </section>
  );
}
