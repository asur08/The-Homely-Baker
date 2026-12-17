'use client';

import { useEffect, useState, type RefObject } from 'react';

/**
 * Counts up every `ms` while the element is on screen and the tab is visible, so a looping
 * demo only plays when someone can see it. Stays at 0 (the still picture) with reduced motion,
 * without IntersectionObserver, or until the element first scrolls into view.
 */
export function useInViewTicker(ref: RefObject<Element | null>, ms: number): number {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window.matchMedia !== 'function' || typeof IntersectionObserver === 'undefined') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: ReturnType<typeof setInterval> | null = null;
    let visible = false;

    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const sync = () => {
      const run = visible && !reduce.matches && document.visibilityState === 'visible';
      if (run && !timer) timer = setInterval(() => setTick((t) => t + 1), ms);
      if (!run) stop();
      if (reduce.matches) setTick(0);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    document.addEventListener('visibilitychange', sync);
    reduce.addEventListener?.('change', sync);
    return () => {
      stop();
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduce.removeEventListener?.('change', sync);
    };
  }, [ref, ms]);

  return tick;
}
