'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { CakeWedge, Cookie, Croissant, Donut, Macaron } from '@/components/landing/Bakes';

type Float = {
  Bake: (p: { className?: string; ground?: boolean }) => ReactNode;
  /** Where it floats around the phone. */
  place: string;
  size: string;
  /** How far it drifts with the pointer, in px: near things move more than far ones. */
  depth: number;
  /** Bob speed and start. */
  dur: number;
  delay: number;
  /** Tilt at rest, in degrees. */
  tilt: number;
  /** In front of the phone or tucked behind it. */
  front?: boolean;
  /** Phones have less room, so only some show there. */
  wide?: boolean;
};

const FLOATS: Float[] = [
  {
    Bake: Donut,
    place: '-left-6 top-2 sm:-left-16 sm:top-6',
    size: 'w-[74px] sm:w-[96px]',
    depth: 18,
    dur: 6.4,
    delay: 0,
    tilt: -12,
    front: true,
  },
  {
    Bake: CakeWedge,
    place: '-right-4 -top-3 sm:-right-14 sm:top-0',
    size: 'w-[70px] sm:w-[92px]',
    depth: 14,
    dur: 7.2,
    delay: -2.4,
    tilt: 8,
    front: true,
  },
  {
    Bake: Macaron,
    place: '-right-20 top-[210px]',
    size: 'w-[70px]',
    depth: 9,
    dur: 5.6,
    delay: -1.2,
    tilt: 14,
    wide: true,
  },
  {
    Bake: Croissant,
    place: '-left-24 top-[260px]',
    size: 'w-[96px]',
    depth: 11,
    dur: 6.8,
    delay: -3.6,
    tilt: -8,
    wide: true,
  },
  {
    Bake: Cookie,
    place: '-left-10 bottom-[70px]',
    size: 'w-[64px]',
    depth: 22,
    dur: 5.2,
    delay: -0.6,
    tilt: 10,
    front: true,
    wide: true,
  },
];

/**
 * The hero drawing's stage: little bakes float and bob around the chat phone, and on a computer
 * they drift a few pixels with the mouse, nearer ones more, so the scene has depth. They pop in
 * after the phone. With reduced motion they simply sit still around it.
 */
export function HeroStage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window.matchMedia !== 'function') return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!fine.matches || reduce.matches) return;
    const host = el.closest('section') ?? el;
    let frame = 0;
    let mx = 0;
    let my = 0;
    const paint = () => {
      frame = 0;
      el.style.setProperty('--mx', mx.toFixed(3));
      el.style.setProperty('--my', my.toFixed(3));
    };
    const move = (e: PointerEvent) => {
      const box = host.getBoundingClientRect();
      mx = ((e.clientX - box.left) / box.width) * 2 - 1;
      my = ((e.clientY - box.top) / box.height) * 2 - 1;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const leave = () => {
      mx = 0;
      my = 0;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    host.addEventListener('pointermove', move as EventListener, {
      passive: true,
    });
    host.addEventListener('pointerleave', leave);
    return () => {
      host.removeEventListener('pointermove', move as EventListener);
      host.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[400px]">
      {FLOATS.filter((f) => !f.front).map((f, i) => (
        <Floating key={i} f={f} i={i} />
      ))}
      <div className="relative z-[1]">{children}</div>
      {FLOATS.filter((f) => f.front).map((f, i) => (
        <Floating key={i} f={f} i={i + 2} />
      ))}
    </div>
  );
}

function Floating({ f, i }: { f: Float; i: number }) {
  const { Bake } = f;
  return (
    <div
      aria-hidden="true"
      className={`bk-par pointer-events-none absolute ${f.front ? 'z-[2]' : 'z-0'} ${f.place} ${f.size} ${f.wide ? 'hidden sm:block' : ''}`}
      style={{ '--d': f.depth } as CSSProperties}
    >
      <div className="bk-pop-in" style={{ '--bk-delay': `${1.1 + i * 0.12}s` } as CSSProperties}>
        <div
          className="bk-float"
          style={
            {
              '--bk-dur': `${f.dur}s`,
              '--bk-delay': `${f.delay}s`,
              '--r': `${f.tilt}deg`,
            } as CSSProperties
          }
        >
          <Bake className="w-full" />
        </div>
      </div>
    </div>
  );
}
