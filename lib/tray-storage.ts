import type { TrayLine } from '@/lib/types';

export interface OpenBoxState {
  boxId: string;
  size: number;
  slots: (string | null)[];
}

export interface PersistedTrayData {
  lines: TrayLine[];
  openBox: OpenBoxState | null;
}

export const EMPTY_TRAY: PersistedTrayData = { lines: [], openBox: null };

export function trayStorageKey(slug: string): string {
  return `tray:${slug}`;
}

export function getSafeTrayStorage(): Storage | null {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return null;
  }
  return window.localStorage;
}

export function readTrayStorage(slug: string): PersistedTrayData {
  const storage = getSafeTrayStorage();
  if (!storage) return EMPTY_TRAY;
  const raw = storage.getItem(trayStorageKey(slug));
  if (!raw) return EMPTY_TRAY;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedTrayData> | null;
    if (!parsed || typeof parsed !== 'object') return EMPTY_TRAY;
    const validOpenBox =
      parsed.openBox &&
      typeof parsed.openBox === 'object' &&
      typeof parsed.openBox.boxId === 'string' &&
      typeof parsed.openBox.size === 'number' &&
      Array.isArray(parsed.openBox.slots)
        ? parsed.openBox
        : null;
    return {
      lines: Array.isArray(parsed.lines) ? parsed.lines : [],
      openBox: validOpenBox,
    };
  } catch {
    return EMPTY_TRAY;
  }
}

export function writeTrayStorage(slug: string, data: PersistedTrayData): boolean {
  const storage = getSafeTrayStorage();
  if (!storage) return false;
  try {
    storage.setItem(trayStorageKey(slug), JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function choicesEqual(
  a: Record<string, string | boolean>,
  b: Record<string, string | boolean>,
): boolean {
  const keysA = Object.keys(a).filter((k) => a[k] !== undefined && a[k] !== '');
  const keysB = Object.keys(b).filter((k) => b[k] !== undefined && b[k] !== '');
  return keysA.length === keysB.length && keysA.every((key) => a[key] === b[key]);
}
