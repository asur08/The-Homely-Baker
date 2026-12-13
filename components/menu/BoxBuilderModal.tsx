'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { OpenBoxState } from '@/lib/tray-store';
import type { BoxDefinition, Product } from '@/lib/types';
import { BoxBuilder } from '@/components/menu/BoxBuilder';
import { usePageScrollLock } from '@/components/site/SmoothScrollProvider';

export interface BoxBuilderModalProps {
  open: boolean;
  onClose: () => void;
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
 * On-demand modal sheet wrapping BoxBuilder with scroll lock, data-lenis-prevent, and Escape close.
 */
export function BoxBuilderModal({
  open,
  onClose,
  ...builderProps
}: BoxBuilderModalProps) {
  usePageScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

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
        aria-labelledby="box-builder-modal-title"
        data-lenis-prevent
        className="motion-sheet max-h-[92dvh] w-full max-w-xl overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-[var(--radius-modal)] border border-ink/15 bg-cream p-5 shadow-[var(--shadow-warm)] sm:rounded-[var(--radius-modal)] sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="box-builder-modal-title" className="font-display text-2xl font-semibold text-ink">
              Build your box
            </h2>
            <p className="mt-0.5 text-xs text-ink/75">
              Pick a box size and fill each slot with your favourites.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close box builder"
            className="hit-area inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-butter"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <BoxBuilder {...builderProps} />
      </div>
    </div>
  );
}
