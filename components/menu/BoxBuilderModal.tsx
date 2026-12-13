'use client';

import type { OpenBoxState } from '@/lib/tray-store';
import type { BoxDefinition, Product } from '@/lib/types';
import { BoxBuilder } from '@/components/menu/BoxBuilder';
import { SwipeSheet } from '@/components/ui/SwipeSheet';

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
 * Swipeable bottom sheet & desktop dialog wrapping BoxBuilder.
 */
export function BoxBuilderModal({
  open,
  onClose,
  ...builderProps
}: BoxBuilderModalProps) {
  return (
    <SwipeSheet
      open={open}
      onClose={onClose}
      titleId="box-builder-modal-title"
      title="Build your box"
      subtitle="Pick a box size and fill each slot with your favourites."
      closeLabel="Close box builder"
      maxWidthClass="max-w-xl"
    >
      <div data-lenis-prevent>
        <BoxBuilder {...builderProps} />
      </div>
    </SwipeSheet>
  );
}
