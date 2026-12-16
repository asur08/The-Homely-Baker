'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Where the line runs: across the top of the three cards (wide screens) or down their left side (phones). */
interface Geo {
  vertical: boolean;
  /** Where the line starts inside the list, in px (left on wide screens, top on phones). */
  start: number;
  length: number;
  /** Where each step's dot sits along the line, 0 to 1. */
  anchors: number[];
}

/** Cards stack below this width, so the line runs down instead of across. */
const STACKED = '(max-width: 1023px)';
/** On phones a dot sits beside each card's round icon: the card's padding plus half the icon. */
const ICON_MIDDLE = 64;

/**
 * The "How it works" steps on a line. As the page scrolls, a cherry rides the line, drawing it in
 * behind itself, and each step lights up as the cherry reaches it, its "step N" label rolling in.
 * The line is scrubbed by scroll position only (no timers), moved with `transform` alone, and only
 * listens to scrolling while the steps are near the screen. With reduced motion everything is shown lit.
 * Without JavaScript the steps are simply shown as plain cards.
 */
export function StepRail({ children, className }: { children: ReactNode; className: string }) {
  const listRef = useRef<HTMLOListElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const beadRef = useRef<HTMLSpanElement>(null);
  const repaintRef = useRef<() => void>(() => {});
  const [geo, setGeo] = useState<Geo | null>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof window.matchMedia !== 'function' || typeof IntersectionObserver === 'undefined') return;
    const steps = Array.from(list.children).filter(
      (el): el is HTMLLIElement => el.tagName === 'LI' && !el.hasAttribute('data-rail'),
    );
    if (steps.length < 2) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let current: Geo | null = null;
    let frame = 0;
    let lastReached = -2;

    const measure = () => {
      const vertical = window.matchMedia(STACKED).matches;
      const points = steps.map((li) => (vertical ? li.offsetTop + ICON_MIDDLE : li.offsetLeft + li.offsetWidth / 2));
      const first = points[0];
      const length = Math.max(1, points[points.length - 1] - first);
      current = { vertical, start: first, length, anchors: points.map((p) => (p - first) / length) };
      lastReached = -2;
      setGeo(current);
    };

    const paint = () => {
      frame = 0;
      const g = current;
      if (!g) return;
      let p = 1;
      if (!reduce.matches) {
        const box = list.getBoundingClientRect();
        const vh = window.innerHeight;
        // Phones: the cherry sits at a reading line 62% down the screen. Wide: it travels while the row crosses the screen.
        p = g.vertical ? (vh * 0.62 - (box.top + g.start)) / g.length : (vh * 0.85 - box.top) / (vh * 0.5);
      }
      p = Math.min(1, Math.max(0, p));
      const travelled = p * g.length;
      if (fillRef.current) fillRef.current.style.transform = g.vertical ? `scaleY(${p})` : `scaleX(${p})`;
      if (beadRef.current) {
        beadRef.current.style.transform = g.vertical
          ? `translate3d(-50%, ${travelled}px, 0) translateY(-50%)`
          : `translate3d(${travelled}px, -50%, 0) translateX(-50%)`;
      }
      let reached = -1;
      g.anchors.forEach((a, i) => {
        if (p > 0 && p >= a - 0.02) reached = i;
      });
      if (reached === lastReached) return;
      lastReached = reached;
      steps.forEach((li, i) => li.toggleAttribute('data-reached', i <= reached));
      list.querySelectorAll('[data-rail-dot]').forEach((dot, i) => dot.toggleAttribute('data-reached', i <= reached));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    repaintRef.current = () => {
      lastReached = -2;
      schedule();
    };

    measure();
    list.dataset.rail = 'on';
    schedule();

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          window.addEventListener('scroll', schedule, { passive: true });
          schedule();
        } else {
          window.removeEventListener('scroll', schedule);
        }
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(list);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      measure();
      schedule();
    });
    ro?.observe(list);
    reduce.addEventListener?.('change', schedule);

    return () => {
      io.disconnect();
      ro?.disconnect();
      reduce.removeEventListener?.('change', schedule);
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      repaintRef.current = () => {};
      delete list.dataset.rail;
      steps.forEach((li) => li.removeAttribute('data-reached'));
    };
  }, []);

  // The dots are drawn after the line is measured, so paint once more to light the ones already passed.
  useEffect(() => {
    if (geo) repaintRef.current();
  }, [geo]);

  return (
    <ol ref={listRef} className={`relative ${className}`}>
      {children}
      {geo && (
        <li
          data-rail
          aria-hidden="true"
          role="presentation"
          className="pointer-events-none absolute list-none"
          style={
            geo.vertical
              ? { left: 18, top: geo.start, height: geo.length, width: 0 }
              : { left: geo.start, top: 22, width: geo.length, height: 0 }
          }
        >
          <span
            className={`absolute rounded-full bg-bk-ink/10 ${geo.vertical ? 'inset-y-0 -left-[2.5px] w-[5px]' : 'inset-x-0 -top-[2.5px] h-[5px]'}`}
          />
          <span
            ref={fillRef}
            className={`absolute rounded-full bg-bk-terra ${
              geo.vertical ? 'inset-y-0 -left-[2.5px] w-[5px] origin-top' : 'inset-x-0 -top-[2.5px] h-[5px] origin-left'
            }`}
            style={{ transform: geo.vertical ? 'scaleY(0)' : 'scaleX(0)' }}
          />
          {geo.anchors.map((a, i) => (
            <span
              key={i}
              data-rail-dot
              className="bk-rail-dot absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-bk-ink bg-white"
              style={geo.vertical ? { left: 0, top: `${a * 100}%` } : { top: 0, left: `${a * 100}%` }}
            />
          ))}
          <span ref={beadRef} className="absolute top-0 left-0 h-[22px] w-[22px] will-change-transform">
            <svg viewBox="0 0 22 22" className="h-full w-full overflow-visible">
              <circle cx="11" cy="11" r="9" fill="var(--color-bk-cherry)" stroke="var(--color-bk-ink)" strokeWidth="2.5" />
              <circle cx="8" cy="8" r="2.4" fill="#fff" />
              <path d="M11 2 C12 -3 16 -5 19 -5" fill="none" stroke="var(--color-bk-ink)" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
        </li>
      )}
    </ol>
  );
}
