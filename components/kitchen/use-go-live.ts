'use client';

import { useEffect, useState } from 'react';
import type { FssaiCheck } from '@/lib/fssai';
import { getFssaiBakerClient } from '@/lib/fssai-client';
import { FSSAI_CHANGED_EVENT, goLiveState, type GoLiveState } from '@/lib/go-live';
import { toIstDateString } from '@/lib/lead-time';
import { isPracticeMode } from '@/lib/repo';
import type { ShopConfig } from '@/lib/types';

export interface GoLiveView {
  /** False until the shop's FSSAI check has loaded (show nothing yet). */
  loaded: boolean;
  state: GoLiveState;
  check: FssaiCheck | null;
}

const OPEN: GoLiveState = { stage: 'live', live: true };

/**
 * The kitchen's view of whether the shop is live, from its FSSAI check. Reloads when the FSSAI
 * card sends a number. Practice mode has no FSSAI records, so its sample shops count as live.
 */
export function useGoLive(shop: Pick<ShopConfig, 'slug' | 'name' | 'area'>): GoLiveView {
  const live = !isPracticeMode();
  const [view, setView] = useState<GoLiveView>({ loaded: !live, state: OPEN, check: null });

  useEffect(() => {
    if (!live) return;
    let alive = true;
    const load = () => {
      getFssaiBakerClient(() => ({ names: [shop.name], area: shop.area }))
        .getCheck(shop.slug)
        .then((check) => {
          if (alive) setView({ loaded: true, state: goLiveState(check, toIstDateString(new Date())), check });
        })
        // Can't tell right now: say nothing rather than a wrong "not live".
        .catch(() => alive && setView({ loaded: false, state: OPEN, check: null }));
    };
    load();
    window.addEventListener(FSSAI_CHANGED_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(FSSAI_CHANGED_EVENT, load);
    };
  }, [live, shop.slug, shop.name, shop.area]);

  return view;
}
