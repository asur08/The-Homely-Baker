'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { EASE_TRANSITION, ensureGsapRegistered, gsap } from '@/lib/anim/gsap';
import { usePrefersReducedMotion } from '@/lib/anim/reduced-motion';
import type { ShopConfig } from '@/lib/types';

interface PreloaderProps {
  shop: ShopConfig;
}

const STATUS_STEPS = ['preheating the oven', 'taking a bite', 'fresh out'] as const;

/** Kept short: most visitors arrive from an Instagram link on a phone and won't wait long. */
export const PRELOADER_TIMING = { minMs: 750, maxMs: 1200, curtainInS: 0.3, curtainOutS: 0.35 } as const;

/** The preloader greets people on the shop's home page only, never on a direct menu or order link. */
export function shouldShowPreloader(pathname: string | null, slug: string): boolean {
  if (!pathname) return false;
  return pathname.replace(/\/+$/, '') === `/s/${slug}`;
}

/**
 * First-visit session preloader (home page only) with rolling counter, SVG bite marks, crumbs,
 * and clip-path wipe. Capped at about 1.2 seconds so it never holds customers up.
 */
export function Preloader({ shop }: PreloaderProps) {
  const maskId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const pathname = usePathname();
  const onHome = shouldShowPreloader(pathname, shop.slug);
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!shop.preloader?.enabled || reduced || !onHome || !ensureGsapRegistered()) return;
    if (window.sessionStorage.getItem(`preloaderSeen:${shop.slug}`) === '1') return;

    setVisible(true);

    let raf = 0;
    let finished = false;
    const start = performance.now();
    const minDuration = PRELOADER_TIMING.minMs;
    const maxDuration = PRELOADER_TIMING.maxMs;
    let assetsReady = false;

    const preloadPromise = Promise.all([
      document.fonts?.ready ?? Promise.resolve(),
      shop.heroImage
        ? new Promise<void>((res) => {
            const img = new window.Image();
            img.onload = () => res();
            img.onerror = () => res();
            img.src = shop.heroImage!;
          })
        : Promise.resolve(),
    ]);
    void preloadPromise.then(() => {
      assetsReady = true;
    });

    const finish = () => {
      if (finished) return;
      finished = true;
      window.sessionStorage.setItem(`preloaderSeen:${shop.slug}`, '1');
      if (!curtainRef.current || !rootRef.current) {
        setVisible(false);
        return;
      }
      const tl = gsap.timeline({
        onComplete: () => setVisible(false),
      });
      tl.fromTo(
        curtainRef.current,
        { clipPath: 'inset(100% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: PRELOADER_TIMING.curtainInS, ease: EASE_TRANSITION },
      ).to(rootRef.current, {
        clipPath: 'inset(0% 0% 100% 0%)',
        duration: PRELOADER_TIMING.curtainOutS,
        ease: EASE_TRANSITION,
      });
    };

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / minDuration);
      const target = assetsReady
        ? Math.round(ratio * 100)
        : Math.min(92, Math.round(ratio * 92));
      setProgress(target);

      if ((assetsReady && elapsed >= minDuration) || elapsed >= maxDuration) {
        setProgress(100);
        setTimeout(finish, 120);
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [shop.preloader?.enabled, shop.slug, shop.heroImage, reduced, onHome]);

  if (!visible) return null;

  const bitesEnabled = shop.preloader?.bites !== false;
  const statusIndex = progress >= 85 ? 2 : progress >= 40 ? 1 : 0;
  const digits = String(progress).padStart(3, '0').split('');

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col justify-between bg-primary p-5 text-ink sm:p-8"
    >
      <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.14em] uppercase">
        <span>{shop.name}</span>
        <span>{shop.cityCode ?? `${shop.area.toUpperCase()} | IN`}</span>
      </div>

      <div className="relative flex flex-col items-center justify-center">
        <svg viewBox="0 0 180 180" className="h-36 w-36 sm:h-44 sm:w-44">
          <defs>
            <mask id={maskId}>
              <rect width="180" height="180" fill="white" />
              {bitesEnabled && progress >= 30 && <circle cx="145" cy="48" r="24" fill="black" />}
              {bitesEnabled && progress >= 55 && <circle cx="154" cy="96" r="20" fill="black" />}
              {bitesEnabled && progress >= 80 && <circle cx="42" cy="140" r="22" fill="black" />}
            </mask>
          </defs>
          <circle cx="90" cy="90" r="76" fill="var(--c-ink)" mask={`url(#${maskId})`} />
          <circle
            cx="90"
            cy="90"
            r="64"
            fill="none"
            stroke="var(--c-cream)"
            strokeOpacity="0.35"
            strokeDasharray="4 4"
            strokeWidth="1.5"
            mask={`url(#${maskId})`}
          />
          <text
            x="90"
            y="96"
            textAnchor="middle"
            fill="var(--c-cream)"
            fontSize="28"
            fontWeight="800"
            className="font-display"
          >
            {shop.monogram ?? shop.orderPrefix}
          </text>
        </svg>

        {bitesEnabled && progress >= 30 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="h-2 w-2 translate-x-14 -translate-y-8 rounded-full bg-ink/70 transition-transform duration-300" />
            {progress >= 55 && (
              <span className="h-1.5 w-1.5 translate-x-16 translate-y-4 rounded-full bg-accent transition-transform duration-300" />
            )}
            {progress >= 80 && (
              <span className="h-2.5 w-2.5 -translate-x-12 translate-y-12 rounded-full bg-ink/80 transition-transform duration-300" />
            )}
          </div>
        )}
      </div>

      <div className="flex items-end justify-between">
        <div className="font-display flex overflow-hidden text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">
          {digits.map((d, idx) => (
            <span key={idx} className="inline-block w-[0.62em] text-center tabular-nums">
              {d}
            </span>
          ))}
        </div>
        <span className="text-xs font-semibold tracking-[0.12em] text-ink/80 uppercase">
          {STATUS_STEPS[statusIndex]}
        </span>
      </div>

      <div
        ref={curtainRef}
        style={{ clipPath: 'inset(100% 0% 0% 0%)' }}
        className="pointer-events-none fixed inset-0 bg-ink"
      />
    </div>
  );
}
