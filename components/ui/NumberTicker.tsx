'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/anim/reduced-motion';

interface NumberTickerProps {
  value: number;
  format?: (val: number) => string;
  durationMs?: number;
  className?: string;
}

/**
 * Tabular numeric counter inspired by Magic UI NumberTicker, respecting
 * prefers-reduced-motion and custom currency formatters (e.g., formatInr).
 */
export function NumberTicker({
  value,
  format = (v) => String(Math.round(v)),
  durationMs = 240,
  className = '',
}: NumberTickerProps) {
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    const canAnimate =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      !prefersReducedMotion() &&
      typeof requestAnimationFrame === 'function';

    if (!canAnimate) {
      currentRef.current = value;
      setDisplay(value);
      return;
    }

    const start = currentRef.current;
    if (start === value) return;
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = progress >= 1 ? value : start + (value - start) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs]);

  return <span className={`tabular-nums ${className}`}>{format(display)}</span>;
}
