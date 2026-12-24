'use client';

import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { pushToast } from '@/components/ui/ToastStack';
import {
  calculateOpenBoxTotalPaise,
  calculateOptionLineUnitPaise,
  isProductAllowedInBox,
} from '@/lib/pricing';
import { MAX_LINE_QTY } from '@/lib/order-limits';
import {
  choicesEqual,
  EMPTY_TRAY,
  getSafeTrayStorage,
  readTrayStorage,
  trayStorageKey,
  writeTrayStorage,
  type PersistedTrayData,
} from '@/lib/tray-storage';
import type { Product, ShopConfig, TrayLine } from '@/lib/types';

import type { OpenBoxState } from '@/lib/tray-storage';
export type { OpenBoxState } from '@/lib/tray-storage';

export interface CheckoutCheck {
  ok: boolean;
  reason?: string;
}

/** Filters an open box against the shop's active boxes and box-eligible products. */
export function sanitizeOpenBox(
  openBox: OpenBoxState | null,
  shop: Pick<ShopConfig, 'boxes'>,
  products: Product[],
): OpenBoxState | null {
  if (!openBox) return null;
  const boxDef = shop.boxes.find((b) => b.id === openBox.boxId);
  if (!boxDef) return null;
  const productMap = new Map(products.map((p) => [p.id, p]));
  if (!products.some((p) => isProductAllowedInBox(p, boxDef.group))) return null;
  return {
    ...openBox,
    slots: openBox.slots.map((id) => {
      const product = id ? productMap.get(id) : undefined;
      return product && isProductAllowedInBox(product, boxDef.group) ? id : null;
    }),
  };
}

/** Evaluates whether a tray's lines and open box are ready for checkout. */
export function checkoutReadiness(
  lines: TrayLine[],
  openBox: OpenBoxState | null,
): CheckoutCheck {
  if (openBox) {
    const remaining = openBox.slots.filter((s) => s === null).length;
    return remaining > 0
      ? { ok: false, reason: `Pick ${remaining} more to fill your box` }
      : { ok: false, reason: 'Add your full box to the basket' };
  }
  return lines.length === 0 ? { ok: false, reason: 'Your basket is empty' } : { ok: true };
}

export interface TrayStoreState extends PersistedTrayData {
  addSimple: (product: Product) => void;
  setSimpleQty: (productId: string, qty: number, unitPricePaise?: number) => void;
  addOptionsLine: (product: Product, choices: Record<string, string | boolean>, qty?: number) => void;
  startBox: (boxId: string, size: number) => void;
  addToBox: (productId: string) => void;
  removeBoxSlot: (slotIndex: number) => void;
  /** Takes the last-added one of this item out of the open box. */
  removeFromBox: (productId: string) => void;
  fillBoxWith: (productId: string, size?: number) => void;
  commitBox: (pricePaise: number) => void;
  commitBoxForShop: (shop: Pick<ShopConfig, 'boxes'>, products: Product[]) => void;
  sanitizeForShop: (shop: Pick<ShopConfig, 'boxes'>, products: Product[]) => void;
  discardOpenBox: () => void;
  removeLine: (lineIndex: number) => void;
  clearTray: () => void;
  canCheckout: () => CheckoutCheck;
}

const storeCache = new Map<string, StoreApi<TrayStoreState>>();
const storageListeners = new Set<string>();
const lastWriteSucceeded = new Map<string, boolean>();

function createSlugTrayStore(slug: string): StoreApi<TrayStoreState> {
  const initial = readTrayStorage(slug);
  if (initial.lines.length > 0 || initial.openBox !== null) {
    lastWriteSucceeded.set(slug, true);
  }

  const store = createStore<TrayStoreState>((set, get) => {
    const commitState = (updater: (state: TrayStoreState) => Partial<PersistedTrayData>) => {
      set((state) => {
        const nextSlice = updater(state);
        const persisted: PersistedTrayData = {
          lines: nextSlice.lines ?? state.lines,
          openBox: nextSlice.openBox !== undefined ? nextSlice.openBox : state.openBox,
        };
        const saved = writeTrayStorage(slug, persisted);
        lastWriteSucceeded.set(slug, saved);
        if (!saved && typeof window !== 'undefined') {
          pushToast('Could not save tray to browser storage (quota exceeded).', 'accent');
        }
        return persisted;
      });
    };

    return {
      lines: initial.lines,
      openBox: initial.openBox,

      addSimple: (product) =>
        commitState((state) => {
          const idx = state.lines.findIndex((l) => l.type === 'simple' && l.productId === product.id);
          if (idx === -1) {
            return { lines: [...state.lines, { type: 'simple', productId: product.id, qty: 1, pricePaise: product.pricePaise }] };
          }
          const existing = state.lines[idx] as Extract<TrayLine, { type: 'simple' }>;
          const nextQty = Math.min(MAX_LINE_QTY, existing.qty + 1);
          const nextLines = [...state.lines];
          nextLines[idx] = { ...existing, qty: nextQty, pricePaise: product.pricePaise * nextQty };
          return { lines: nextLines };
        }),

      setSimpleQty: (productId, wantedQty, unitPricePaise) =>
        commitState((state) => {
          const qty = Math.min(MAX_LINE_QTY, wantedQty);
          const idx = state.lines.findIndex((l) => l.type === 'simple' && l.productId === productId);
          if (qty <= 0) return idx === -1 ? {} : { lines: state.lines.filter((_, i) => i !== idx) };
          if (idx === -1) {
            return unitPricePaise === undefined
              ? {}
              : { lines: [...state.lines, { type: 'simple', productId, qty, pricePaise: unitPricePaise * qty }] };
          }
          const existing = state.lines[idx] as Extract<TrayLine, { type: 'simple' }>;
          const unit = unitPricePaise ?? Math.round(existing.pricePaise / existing.qty);
          const nextLines = [...state.lines];
          nextLines[idx] = { ...existing, qty, pricePaise: unit * qty };
          return { lines: nextLines };
        }),

      addOptionsLine: (product, choices, qty = 1) => {
        const safeQty = Math.min(MAX_LINE_QTY, Math.max(1, Math.floor(qty)));
        const unitPaise = calculateOptionLineUnitPaise(product, choices);
        const normalized: Record<string, string | boolean> = {};
        for (const [k, v] of Object.entries(choices)) {
          if (v !== undefined && v !== '') normalized[k] = v;
        }
        commitState((state) => {
          const idx = state.lines.findIndex(
            (l) => l.type === 'options' && l.productId === product.id && choicesEqual(l.choices, normalized),
          );
          if (idx === -1) {
            return { lines: [...state.lines, { type: 'options', productId: product.id, choices: normalized, qty: safeQty, pricePaise: unitPaise * safeQty }] };
          }
          const existing = state.lines[idx] as Extract<TrayLine, { type: 'options' }>;
          const nextQty = Math.min(MAX_LINE_QTY, existing.qty + safeQty);
          const nextLines = [...state.lines];
          nextLines[idx] = { ...existing, qty: nextQty, pricePaise: unitPaise * nextQty };
          return { lines: nextLines };
        });
      },

      startBox: (boxId, size) =>
        commitState((state) => {
          const safeSize = Math.max(1, Math.floor(size));
          if (state.openBox?.boxId === boxId) {
            const filled = state.openBox.slots.filter((s): s is string => s !== null);
            return { openBox: { boxId, size: safeSize, slots: Array.from({ length: safeSize }, (_, i) => filled[i] ?? null) } };
          }
          return { openBox: { boxId, size: safeSize, slots: Array.from({ length: safeSize }, () => null) } };
        }),

      addToBox: (productId) =>
        commitState((state) => {
          if (!state.openBox) return {};
          const emptyIdx = state.openBox.slots.indexOf(null);
          if (emptyIdx === -1) return {};
          const nextSlots = [...state.openBox.slots];
          nextSlots[emptyIdx] = productId;
          return { openBox: { ...state.openBox, slots: nextSlots } };
        }),

      removeBoxSlot: (slotIndex) =>
        commitState((state) => {
          if (!state.openBox || slotIndex < 0 || slotIndex >= state.openBox.slots.length) return {};
          const nextSlots = [...state.openBox.slots];
          nextSlots[slotIndex] = null;
          return { openBox: { ...state.openBox, slots: nextSlots } };
        }),

      removeFromBox: (productId) =>
        commitState((state) => {
          if (!state.openBox) return {};
          const idx = state.openBox.slots.lastIndexOf(productId);
          if (idx === -1) return {};
          const nextSlots = [...state.openBox.slots];
          nextSlots[idx] = null;
          return { openBox: { ...state.openBox, slots: nextSlots } };
        }),

      fillBoxWith: (productId, size) =>
        commitState((state) => {
          if (!state.openBox) return {};
          const targetSize = size !== undefined ? Math.max(1, Math.floor(size)) : state.openBox.size;
          const base = Array.from({ length: targetSize }, (_, i) => state.openBox!.slots[i] ?? null);
          return { openBox: { ...state.openBox, size: targetSize, slots: base.map((s) => s ?? productId) } };
        }),

      commitBox: (pricePaise) =>
        commitState((state) => {
          if (!state.openBox || state.openBox.slots.some((s) => s === null)) return {};
          const counts = new Map<string, number>();
          for (const id of state.openBox.slots) {
            if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
          }
          const items = Array.from(counts.entries()).map(([productId, qty]) => ({ productId, qty }));
          return {
            lines: [...state.lines, { type: 'box', boxId: state.openBox.boxId, size: state.openBox.size, items, pricePaise }],
            openBox: null,
          };
        }),

      commitBoxForShop: (shop, products) =>
        commitState((state) => {
          const cleanBox = sanitizeOpenBox(state.openBox, shop, products);
          if (!cleanBox || cleanBox.slots.some((s) => s === null)) return {};
          const productMap = new Map(products.map((p) => [p.id, p]));
          const pricePaise = calculateOpenBoxTotalPaise(cleanBox.slots, productMap);
          const counts = new Map<string, number>();
          for (const id of cleanBox.slots) {
            if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
          }
          const items = Array.from(counts.entries()).map(([productId, qty]) => ({ productId, qty }));
          return {
            lines: [...state.lines, { type: 'box', boxId: cleanBox.boxId, size: cleanBox.size, items, pricePaise }],
            openBox: null,
          };
        }),

      sanitizeForShop: (shop, products) => {
        const current = get().openBox;
        if (!current) return;
        const clean = sanitizeOpenBox(current, shop, products);
        const changed =
          clean === null ||
          clean.slots.some((slot, idx) => slot !== current.slots[idx]);
        if (changed) {
          commitState(() => ({ openBox: clean }));
        }
      },

      discardOpenBox: () => commitState(() => ({ openBox: null })),
      removeLine: (lineIndex) => commitState((state) => ({ lines: state.lines.filter((_, i) => i !== lineIndex) })),
      clearTray: () => commitState(() => EMPTY_TRAY),

      canCheckout: () => {
        const { lines, openBox } = get();
        return checkoutReadiness(lines, openBox);
      },
    };
  });

  if (typeof window !== 'undefined' && !storageListeners.has(slug)) {
    storageListeners.add(slug);
    window.addEventListener('storage', (event) => {
      if (event.key === null || event.key === trayStorageKey(slug)) {
        const synced = readTrayStorage(slug);
        store.setState({ lines: synced.lines, openBox: synced.openBox });
      }
    });
  }

  return store;
}

function getOrCreateTrayStore(slug: string): StoreApi<TrayStoreState> {
  let store = storeCache.get(slug);
  if (!store) {
    store = createSlugTrayStore(slug);
    storeCache.set(slug, store);
  } else {
    const storage = getSafeTrayStorage();
    if (
      storage &&
      lastWriteSucceeded.get(slug) === true &&
      storage.getItem(trayStorageKey(slug)) === null
    ) {
      const current = store.getState();
      if (current.lines.length > 0 || current.openBox !== null) {
        lastWriteSucceeded.set(slug, false);
        store.setState(EMPTY_TRAY);
      }
    }
  }
  return store;
}

/** Returns the imperative Zustand state & actions API for a shop slug's tray. */
export function getTrayApi(slug: string): TrayStoreState {
  return getOrCreateTrayStore(slug).getState();
}

/** React hook subscribing to a shop slug's tray store. */
export function useTrayStore(slug: string): TrayStoreState;
export function useTrayStore<T>(slug: string, selector: (state: TrayStoreState) => T): T;
export function useTrayStore<T>(
  slug: string,
  selector?: (state: TrayStoreState) => T,
): TrayStoreState | T {
  const store = getOrCreateTrayStore(slug);
  return useStore(store, selector ?? ((state) => state as unknown as T));
}

/**
 * What the basket counter shows everywhere (header and bottom bar): items in the basket, plus the
 * box being filled as one item once something is in it.
 */
export function countBasketItems(lines: TrayLine[], openBox: OpenBoxState | null): number {
  return countTrayItems(lines) + (openBox && openBox.slots.some(Boolean) ? 1 : 0);
}

/** Counts total items across tray lines (counting each committed box as 1 item). */
export function countTrayItems(lines: TrayLine[]): number {
  return lines.reduce((sum, line) => (line.type === 'box' ? sum + 1 : sum + Math.max(0, line.qty)), 0);
}
