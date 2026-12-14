'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { THEME_DESIGNS, THEME_FONTS, THEME_IDS, type ThemeMood } from '@/lib/themes';
import type { ThemePresetName } from '@/lib/types';
import { Eyebrow, Wave, sectionTitle } from '@/components/landing/Decor';

const MOODS: { mood: ThemeMood; label: string; title: string }[] = [
  { mood: 'formal', label: 'Formal', title: 'Smart and classic' },
  { mood: 'semi-formal', label: 'Semi-formal', title: 'Warm and relaxed' },
  { mood: 'playful', label: 'Playful', title: 'Fun and playful' },
];

/**
 * The 12 shop designs as a tray of macarons. Tapping one shows what it is like and links to try it.
 * Each design's own font only loads once the tray is close to the screen.
 */
export function DesignShelf({ canTry }: { canTry: boolean }) {
  const [picked, setPicked] = useState<ThemePresetName>('verbena');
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
    <>
      <section ref={shelfRef} className="relative z-[1] bg-bk-butter px-5 pt-[70px] pb-[90px] sm:px-6">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-[34px]">
          <div className="bk-rise flex max-w-[680px] flex-col gap-2.5">
            <Eyebrow>pick your look</Eyebrow>
            <h2 className={sectionTitle}>Twelve shop designs, like a tray of macarons</h2>
            <p className="text-lg leading-[1.6] text-bk-cocoa">
              From smart patisserie to cosy and playful. Tap one to see it, and switch any time in Settings.
            </p>
          </div>

          <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
            {MOODS.map(({ mood, label, title }) => (
              <div
                key={mood}
                className="bk-rise flex flex-col gap-4 rounded-[32px] border-[2.5px] border-bk-ink bg-white p-[22px]"
              >
                <p className="text-[15px] font-extrabold">{title}</p>
                <div className="grid grid-cols-4 gap-2.5 text-center" role="group" aria-label={`${title} designs`}>
                  {THEME_IDS.filter((id) => THEME_DESIGNS[id].mood === mood).map((id) => {
                    const d = THEME_DESIGNS[id];
                    const on = id === picked;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={on}
                        aria-label={`${d.name}, ${label}`}
                        onClick={() => setPicked(id)}
                        className="flex min-w-0 cursor-pointer flex-col items-center rounded-2xl"
                      >
                        <span
                          data-jar-face
                          className={`bk-mac flex h-[62px] w-[62px] max-w-full items-center justify-center rounded-full border-[2.5px] border-bk-ink text-[22px] ${
                            on ? 'ring-4 ring-bk-terra ring-offset-2' : ''
                          }`}
                          style={{
                            background: d.tokens.cream,
                            color: d.tokens.accent,
                            fontFamily: near ? THEME_FONTS[d.displayFont] : 'Georgia, serif',
                            fontWeight: d.displayWeight ?? 600,
                          }}
                        >
                          Aa
                        </span>
                        <span className={`mt-1.5 text-xs leading-tight ${on ? 'font-extrabold text-bk-terra' : 'font-bold'}`}>
                          {d.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div
            className="flex flex-col gap-4 rounded-[28px] border-[2.5px] border-bk-ink bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
            aria-live="polite"
          >
            <p className="text-[15.5px] leading-[1.55] text-bk-cocoa">
              <span className="font-bake text-xl font-bold text-bk-ink">{design.name}.</span> {design.description}
            </p>
            <Link href={canTry ? `/themes/try/${design.id}` : '/themes'} prefetch={false} className="btn-quiet shrink-0">
              {canTry ? `Try ${design.name} on a sample shop` : 'See all twelve designs'}
            </Link>
          </div>
        </div>
      </section>
      <Wave from="butter" to="cream" />
    </>
  );
}
