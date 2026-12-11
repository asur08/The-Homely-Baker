'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { motionStyle } from '@/lib/motion';
import { THEME_DESIGNS, THEME_FONTS, THEME_IDS, type ThemeMood } from '@/lib/themes';
import type { ThemePresetName } from '@/lib/types';

const MOODS: { mood: ThemeMood; label: string }[] = [
  { mood: 'formal', label: 'Formal' },
  { mood: 'semi-formal', label: 'Semi-formal' },
  { mood: 'playful', label: 'Playful' },
];

/**
 * The 10 shop designs as jars on a shelf. Tapping a jar picks it and bounces it in that design's
 * own motion feel (calm for formal, bouncy for playful).
 */
export function DesignShelf({ canTry }: { canTry: boolean }) {
  const [picked, setPicked] = useState<ThemePresetName>('fresh');
  const [taps, setTaps] = useState(0);
  const design = THEME_DESIGNS[picked];
  // Each jar's "Aa" is in its design's own face: ten font downloads. Only start them when the
  // shelf is nearly on screen, so visitors who never scroll this far don't pay for them.
  const shelfRef = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = shelfRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={shelfRef} className="[content-visibility:auto] [contain-intrinsic-size:auto_900px]">
      <div className="mx-auto max-w-[1120px] px-5 py-18 sm:px-8 lg:py-28">
        <h2 className="reveal max-w-[40rem] font-heading text-[1.875rem] leading-[1.1] font-extrabold sm:text-[2.375rem]">
          Ten looks to match your cakes
        </h2>
        <p className="reveal mt-4 max-w-[34rem] text-[17px] leading-[1.55] text-steel sm:text-lg">
          From calm and classic to bright and bouncy. Tap a jar to see how it feels. You can change it any time.
        </p>

        <div className="-mx-5 mt-10 flex snap-x gap-8 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-[4fr_3fr_3fr] lg:overflow-visible lg:px-0">
          {MOODS.map(({ mood, label }) => (
            <div key={mood} className="shrink-0 snap-start">
              <div className="flex items-end gap-3" role="group" aria-label={`${label} designs`}>
                {THEME_IDS.filter((id) => THEME_DESIGNS[id].mood === mood).map((id) => {
                  const d = THEME_DESIGNS[id];
                  const on = id === picked;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={on}
                      aria-label={`${d.name}, ${label}`}
                      onClick={() => {
                        setPicked(id);
                        setTaps((n) => n + 1);
                      }}
                      style={motionStyle(d.mood) as CSSProperties}
                      className="group flex w-[78px] flex-col items-center"
                    >
                      <span
                        key={on ? taps : 0}
                        className={`flex w-full flex-col items-center ${on && taps > 0 ? 'motion-pop-soft' : ''}`}
                      >
                        <span aria-hidden="true" className="h-3 w-12 rounded-t-md border-2 border-b-0 border-sign" style={{ background: d.tokens.accent }} />
                        <span
                          aria-hidden="true"
                          className={`flex h-[104px] w-full flex-col justify-between overflow-hidden rounded-[22px] border-2 p-2 ${
                            on ? 'border-sign shadow-[3px_3px_0_var(--color-sign)]' : 'border-sign/25'
                          }`}
                          style={{ background: d.tokens.cream, color: d.tokens.ink }}
                        >
                          <span
                            data-jar-face
                            className="block text-[17px] leading-none"
                            style={{ fontFamily: near ? THEME_FONTS[d.displayFont] : 'Georgia, serif', fontWeight: d.displayWeight ?? 600 }}
                          >
                            Aa
                          </span>
                          <span className="block h-5 rounded-md" style={{ background: d.tokens.primary }} />
                          <span className="flex gap-1">
                            {[d.tokens.accent, d.tokens.ink, d.tokens.success].map((c) => (
                              <span key={c} className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
                            ))}
                          </span>
                        </span>
                      </span>
                      <span className={`mt-2 text-xs ${on ? 'font-bold' : 'text-steel'}`}>{d.name}</span>
                    </button>
                  );
                })}
              </div>
              <div aria-hidden="true" className="mt-1 h-2.5 rounded-full bg-sign" />
              <p className="mt-2 text-sm font-semibold text-steel">{label}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-3 rounded-3xl bg-mint p-5 sm:flex-row sm:items-center sm:justify-between" aria-live="polite">
          <p className="text-[16px] leading-[1.5]">
            <span className="font-heading text-lg font-extrabold">{design.name}.</span> {design.description}
          </p>
          <Link
            href={canTry ? `/themes/try/${design.id}` : '/themes'}
            prefetch={false}
            className="shrink-0 rounded-full border-2 border-sign bg-white px-5 py-2.5 text-sm font-semibold"
          >
            {canTry ? `Try ${design.name} on a sample shop` : 'See all ten designs'}
          </Link>
        </div>
      </div>
    </section>
  );
}
