'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { ensureGsapRegistered, gsap, ScrollTrigger } from '@/lib/anim/gsap';
import { usePrefersReducedMotion } from '@/lib/anim/reduced-motion';

export const LenisContext = createContext<Lenis | null>(null);

export function useLenisInstance(): Lenis | null {
  return useContext(LenisContext);
}

let activeScrollLocks = 0;
let savedBodyOverflow: string | null = null;

/**
 * While `active` (a sheet or dialog is open) the page behind stays still: Lenis stops and the body
 * stops scrolling. Ref-counted so transitioning between dialogs never unlocks prematurely.
 */
export function usePageScrollLock(active: boolean): void {
  const lenis = useLenisInstance();
  useEffect(() => {
    if (!active) return;
    if (activeScrollLocks === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    activeScrollLocks += 1;
    lenis?.stop();
    return () => {
      activeScrollLocks = Math.max(0, activeScrollLocks - 1);
      if (activeScrollLocks === 0) {
        document.body.style.overflow = savedBodyOverflow ?? '';
        savedBodyOverflow = null;
        lenis?.start();
      }
    };
  }, [active, lenis]);
}

/**
 * Syncs Lenis smooth scrolling to GSAP's ticker and ScrollTrigger unless reduced motion is enabled.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    if (!ensureGsapRegistered() || reduced || typeof window === 'undefined') {
      setLenis(null);
      return;
    }

    const instance = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
    });
    setLenis(instance);

    instance.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => {
      instance.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      instance.destroy();
      setLenis(null);
    };
  }, [reduced]);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}
