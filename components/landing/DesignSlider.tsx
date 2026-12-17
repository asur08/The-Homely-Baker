'use client';

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type Core from 'smooothy';
import { THEME_DESIGNS } from '@/lib/themes';
import type { ThemePresetName } from '@/lib/types';
import { DesignPreview } from '@/components/landing/DesignPreview';

interface DesignSliderProps {
  ids: ThemePresetName[];
  picked: ThemePresetName;
  onPick: (id: ThemePresetName) => void;
  fonts: boolean;
  canTry: boolean;
}

const arrow =
  'inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-[2.5px] border-bk-ink bg-white text-bk-ink shadow-[0_4px_0_var(--color-bk-ink)]';

/**
 * All twelve shop designs in a row people can swipe or drag through, one centred at a time, looping
 * round at the end. Smooothy (MIT) moves it and is only downloaded once the page is open; until then,
 * and without JavaScript, the row is an ordinary sideways-scrolling strip. The macaron tray above and
 * the arrow buttons below move it too, so it works by keyboard and screen reader as well as by touch.
 */
export function DesignSlider({ ids, picked, onPick, fonts, canTry }: DesignSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<Core | null>(null);
  const reduceRef = useRef(false);
  /** While the slider glides to a design picked elsewhere, the designs it passes on the way are not picks. */
  const headingTo = useRef<number | null>(null);
  const press = useRef(0);
  const mounted = useRef(false);
  const latest = useRef({ ids, onPick, picked });
  latest.current = { ids, onPick, picked };

  const index = Math.max(0, ids.indexOf(picked));
  const [shown, setShown] = useState(index);
  const [ready, setReady] = useState(false);
  const n = ids.length;

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof window.matchMedia !== 'function' || typeof IntersectionObserver === 'undefined') return;
    reduceRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alive = true;
    let frame = 0;
    let slider: Core | null = null;
    let io: IntersectionObserver | null = null;

    const loop = () => {
      slider?.update();
      frame = requestAnimationFrame(loop);
    };

    import('smooothy').then(({ default: Smooothy }) => {
      if (!alive) return;
      const reduce = reduceRef.current;
      slider = new Smooothy(track, {
        infinite: true,
        snap: true,
        lerpFactor: reduce ? 1 : 0.3,
        snapStrength: reduce ? 1 : 0.12,
        // One card's width of drag moves one card: the row follows the finger.
        onResize: (core) => {
          core.config.dragSensitivity = 1 / Math.max(1, core.viewport.itemWidth);
        },
        onSlideChange: (current) => {
          setShown(current);
          const goal = headingTo.current;
          if (goal !== null && current !== goal) return;
          headingTo.current = null;
          const id = latest.current.ids[current];
          if (id && id !== latest.current.picked) latest.current.onPick(id);
        },
      });
      const start = Math.max(0, latest.current.ids.indexOf(latest.current.picked));
      slider.current = slider.target = -start;
      slider.init();
      sliderRef.current = slider;
      setReady(true);
      // The frame loop only runs while the row is on screen.
      io = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        frame = entry.isIntersecting ? requestAnimationFrame(loop) : 0;
      });
      io.observe(track);
    });

    return () => {
      alive = false;
      io?.disconnect();
      cancelAnimationFrame(frame);
      slider?.destroy();
      sliderRef.current = null;
    };
  }, []);

  // A design picked in the tray or with the arrows: glide the short way round to it.
  useEffect(() => {
    const slider = sliderRef.current;
    const track = trackRef.current;
    if (!slider) {
      // Plain strip (before the slider loads): scroll the picked card to the middle.
      const card = track?.children[index] as HTMLElement | undefined;
      if (track && card && typeof track.scrollTo === 'function') {
        const left = card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2;
        track.scrollTo({ left, behavior: mounted.current ? 'smooth' : 'auto' });
      }
      mounted.current = true;
      setShown(index);
      return;
    }
    // Where it is heading now (its own count only updates on the next frame).
    const at = ((Math.round(-slider.target) % n) + n) % n;
    if (at === index) return;
    let step = (((index - at) % n) + n) % n;
    if (step > n / 2) step -= n;
    headingTo.current = index;
    slider.target = Math.round(slider.target) - step;
    if (reduceRef.current) slider.current = slider.target;
  }, [index, n, ready]);

  const go = (by: number) => onPick(ids[(((index + by) % n) + n) % n]);
  const design = THEME_DESIGNS[picked];

  return (
    <div className="flex flex-col gap-5" role="region" aria-roledescription="carousel" aria-label="The twelve shop designs">
      <div className="-my-6 overflow-hidden py-6">
        <div
          ref={trackRef}
          data-ready={ready || undefined}
          className="bk-slider flex snap-x snap-mandatory overflow-x-auto px-[calc((100%-var(--bk-slide))/2)] [scrollbar-width:none] data-[ready]:snap-none data-[ready]:overflow-visible"
          style={{ '--bk-slide': 'clamp(260px, 38%, 420px)' } as CSSProperties}
          onPointerDown={(e: PointerEvent) => {
            press.current = e.clientX;
            headingTo.current = null;
          }}
        >
          {ids.map((id, i) => (
            <div
              key={id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${THEME_DESIGNS[id].name}, ${i + 1} of ${n}`}
              data-active={i === shown || undefined}
              className="bk-slide w-[var(--bk-slide)] shrink-0 snap-center px-2.5 select-none"
              onClick={(e) => {
                // A tap on a side card brings it to the middle; a drag that ends over it does not.
                if (Math.abs(e.clientX - press.current) < 6 && i !== index) onPick(id);
              }}
            >
              <DesignPreview design={THEME_DESIGNS[id]} fonts={fonts} />
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button type="button" className={arrow} aria-label="Previous design" onClick={() => go(-1)}>
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <p className="min-w-[9.5rem] text-center text-[15px] font-bold text-bk-cocoa" aria-live="polite">
            {design.name} · {index + 1} of {n}
          </p>
          <button type="button" className={arrow} aria-label="Next design" onClick={() => go(1)}>
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <Link href={canTry ? `/themes/try/${design.id}` : '/themes'} prefetch={false} className="btn-quiet shrink-0">
          {canTry ? `Try ${design.name} on a sample shop` : 'See all twelve designs'}
        </Link>
      </div>
    </div>
  );
}
