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
 * The 7 distinct Theme Archetypes displayed as live tactile specimens.
 * Picking a specimen applies that archetype's real border, shadow, corner shape, and motion bounce.
 */
export function DesignShelf({ canTry }: { canTry: boolean }) {
  const [picked, setPicked] = useState<ThemePresetName>('verbena');
  const [taps, setTaps] = useState(0);
  const design = THEME_DESIGNS[picked];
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
    <section ref={shelfRef} className="border-b border-sign/12 [content-visibility:auto] [contain-intrinsic-size:auto_900px]">
      <div className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-[42rem]">
          <p className="font-mono text-[11px] tracking-[0.14em] text-steel uppercase">
            04 · Storefront Archetypes
          </p>
          <h2 className="reveal font-heading mt-3 text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.02em] text-sign sm:text-[2.75rem]">
            Seven looks to match your <em className="font-normal italic text-sienna">cakes</em>
          </h2>
          <p className="reveal mt-4 max-w-[36rem] text-[16px] leading-[1.6] text-steel sm:text-[17px]">
            From quiet patisserie hairlines to dark ganache, bold Sunday posters, and bubbly candy pills. Tap a specimen
            to feel its shape, shadow, and spring.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-3">
          {MOODS.map(({ mood, label }) => {
            const groupIds = THEME_IDS.filter((id) => THEME_DESIGNS[id].mood === mood);
            return (
              <div key={mood} className="min-w-0 space-y-3 border-t border-sign/15 pt-4">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-steel uppercase">{label}</p>
                  <span className="font-mono text-[11px] text-steel/70">{groupIds.length} looks</span>
                </div>

                <div className="grid grid-cols-2 gap-3" role="group" aria-label={`${label} designs`}>
                  {groupIds.map((id) => {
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
                        className="group flex flex-col text-left"
                      >
                        <span
                          key={on ? taps : 0}
                          className={`atelier-card-hover flex h-[116px] w-full flex-col justify-between overflow-hidden p-3 transition-all ${
                            on ? 'ring-2 ring-sign ring-offset-2 ring-offset-paper' : ''
                          } ${on && taps > 0 ? 'motion-pop' : ''}`}
                          style={{
                            background: d.tokens.cream,
                            color: d.tokens.ink,
                            borderRadius: `${Math.min(d.radius.card, 20)}px`,
                            borderWidth: `${Math.max(1, d.borderWidth)}px`,
                            borderStyle: 'solid',
                            borderColor: d.borderWidth >= 2 ? d.tokens.ink : 'color-mix(in oklab, currentColor 18%, transparent)',
                            boxShadow: d.shadow,
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              data-jar-face
                              className="block text-[24px] leading-none"
                              style={{
                                fontFamily: near ? THEME_FONTS[d.displayFont] : 'Georgia, serif',
                                fontWeight: d.displayWeight ?? 600,
                              }}
                            >
                              Aa
                            </span>
                            <span
                              aria-hidden="true"
                              className="h-3 w-3 border border-current/25"
                              style={{
                                background: d.tokens.accent,
                                borderRadius: d.radius.button >= 9999 ? '9999px' : `${d.radius.button}px`,
                              }}
                            />
                          </div>

                          <div className="space-y-1.5">
                            <span
                              aria-hidden="true"
                              className="block h-2.5 w-full"
                              style={{
                                background: d.tokens.primary,
                                borderRadius: d.radius.button >= 9999 ? '9999px' : `${Math.min(d.radius.tile, 6)}px`,
                              }}
                            />
                            <div className="flex items-center justify-between gap-1">
                              <span className="flex gap-1">
                                {[d.tokens.ink, d.tokens.accent, d.tokens.success].map((c) => (
                                  <span key={c} className="h-2 w-2 rounded-full" style={{ background: c }} />
                                ))}
                              </span>
                              <span className="truncate font-mono text-[10px] tracking-[0.06em] uppercase opacity-80">
                                {d.chrome}
                              </span>
                            </div>
                          </div>
                        </span>

                        <span className={`mt-2 text-xs ${on ? 'font-semibold text-sign' : 'text-steel'}`}>
                          {d.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="mt-10 flex flex-col gap-4 rounded border border-sign/15 bg-ivory p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          aria-live="polite"
        >
          <p className="text-[15px] leading-[1.55] text-steel">
            <span className="font-heading text-xl font-semibold text-sign">{design.name}.</span>{' '}
            {design.description}
          </p>
          <Link
            href={canTry ? `/themes/try/${design.id}` : '/themes'}
            prefetch={false}
            className="btn-quiet shrink-0"
          >
            {canTry ? `Try ${design.name} on a sample shop` : 'See all seven designs'}
          </Link>
        </div>
      </div>
    </section>
  );
}
