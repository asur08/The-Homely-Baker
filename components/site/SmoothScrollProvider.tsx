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

/**
 * While `active` (a sheet or dialog is open) the page behind stays still: Lenis stops and the body
 * stops scrolling. Both come back on close or unmount. Mark the sheet's own scroller with
 * `data-lenis-prevent` so the mouse wheel scrolls it.
 */
export function usePageScrollLock(active: boolean): void {
  const lenis = useLenisInstance();
  useEffect(() => {
    if (!active) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    lenis?.stop();
    return () => {
      document.body.style.overflow = previous;
      lenis?.start();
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
      instance.destroy();
      setLenis(null);
    };
  }, [reduced]);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}
