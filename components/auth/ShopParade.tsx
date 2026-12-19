'use client';

import { useEffect, useMemo, useState } from 'react';
import { THEME_DESIGNS, THEME_IDS } from '@/lib/themes';
import { usePrefersReducedMotion } from '@/lib/anim/reduced-motion';
import { previewFromWizard } from '@/components/signup/preview-draft';
import { sampleWizardState } from '@/components/signup/wizard-state';
import { LiveShopPreview } from '@/components/signup/LiveShopPreview';
import '@/components/signup/live-preview.css';

const EVERY_MS = 3200;

/**
 * Beside the login form on wide screens: a sample shop in a drawn phone, trying on one design after
 * another. Stands still with reduced motion, and while the tab is hidden.
 */
export function ShopParade() {
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const sample = useMemo(() => previewFromWizard(sampleWizardState(), 5), []);

  useEffect(() => {
    if (reduced) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') setIndex((i) => (i + 1) % THEME_IDS.length);
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, [reduced]);

  const id = THEME_IDS[index];
  return (
    <aside aria-label="A sample shop in our designs" className="hidden lg:block">
      <div className="mx-auto w-[340px]">
        <div className="lp-phone">
          <div className="lp-screen h-[520px]">
            <LiveShopPreview shop={{ ...sample, themePreset: id }} />
          </div>
        </div>
        <p className="mt-5 text-center font-hand text-[26px] leading-none text-bk-terra">
          a sample shop in{' '}
          <span key={id} className="bk-ink-in">
            {THEME_DESIGNS[id].name}
          </span>
        </p>
        <p className="mt-2 text-center text-[15px] text-bk-cocoa">Your shop, your design, one link for every order.</p>
      </div>
    </aside>
  );
}
