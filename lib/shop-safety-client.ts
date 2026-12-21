'use client';

import { useEffect } from 'react';
import { create } from 'zustand';
import { normalizeIndianPhone } from '@/lib/phone';
import type { ShopSafety } from '@/lib/shop-safety';

// Browser side of shop safety. Live mode talks to /api/shops/<slug>/safety; practice (demo) mode
// keeps blocked numbers in memory so the button can be tried, and never shows a change warning.

interface SafetyState {
  slug: string | null;
  loaded: boolean;
  safety: ShopSafety;
  load(slug: string): Promise<void>;
  setBlocked(phone: string, blocked: boolean): Promise<void>;
}

/** Same test as isLiveMode() in lib/repo, kept local so kitchen tests that mock lib/repo still work. */
const isLiveMode = () => process.env.NEXT_PUBLIC_DATA_MODE === 'live';

const EMPTY: ShopSafety = { blockedPhones: [], recentChanges: [] };

async function jsonOrThrow<T>(response: Response, fallback: string): Promise<T> {
  const data = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!response.ok || !data) throw new Error(data?.message ?? fallback);
  return data;
}

export const useShopSafetyStore = create<SafetyState>((set, get) => ({
  slug: null,
  loaded: false,
  safety: EMPTY,
  async load(slug) {
    if (get().slug === slug && get().loaded) return;
    set({ slug, loaded: false, safety: EMPTY });
    if (!isLiveMode()) {
      set({ loaded: true });
      return;
    }
    try {
      const r = await fetch(`/api/shops/${encodeURIComponent(slug)}/safety`, { cache: 'no-store' });
      const { safety } = await jsonOrThrow<{ safety: ShopSafety }>(r, 'Could not load blocked numbers.');
      if (get().slug === slug) set({ safety, loaded: true });
    } catch {
      // The kitchen works without this; the warning and the block list just stay empty.
      if (get().slug === slug) set({ loaded: true });
    }
  },
  async setBlocked(rawPhone, blocked) {
    const slug = get().slug;
    if (!slug) return;
    const phone = normalizeIndianPhone(rawPhone);
    if (isLiveMode()) {
      const r = await fetch(`/api/shops/${encodeURIComponent(slug)}/safety`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, blocked }),
      });
      await jsonOrThrow(r, 'Could not save that. Please try again.');
    }
    const others = get().safety.blockedPhones.filter((p) => p !== phone);
    set({ safety: { ...get().safety, blockedPhones: blocked ? [phone, ...others] : others } });
  },
}));

/** Loads the shop's safety details once per kitchen visit and returns the store. */
export function useShopSafety(slug: string) {
  const store = useShopSafetyStore();
  const { load } = store;
  useEffect(() => {
    void load(slug);
  }, [slug, load]);
  return store;
}
