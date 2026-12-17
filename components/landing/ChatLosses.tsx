'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { BRAND_NAME, sampleOrderLink } from '@/lib/brand';
import { formatInr } from '@/lib/format';
import { Eyebrow, sectionTitle } from '@/components/landing/Decor';

const LOST = [
  {
    line: 'Sorry, did you mean this Saturday or next?',
    tag: 'Wrong date',
    tone: 'bg-bk-rose-tint text-bk-rose-ink',
    shape: 'rounded-[22px_22px_22px_6px] left-0',
    tilt: -14,
  },
  {
    line: 'Oh no, you wanted "Happy Birthday Ammu" on it?',
    tag: 'Lost cake message',
    tone: 'bg-bk-butter text-bk-honey-ink',
    shape: 'rounded-[22px_22px_6px_22px] right-0',
    tilt: 12,
  },
  {
    line: 'Reminder: could you send the advance today?',
    tag: 'Unpaid advance',
    tone: 'bg-bk-mint text-bk-mint-ink',
    shape: 'rounded-[22px_22px_22px_6px] left-0 sm:left-6',
    tilt: -8,
  },
];

const ROWS = [
  { label: 'When', value: 'This Saturday · 4 to 6 PM' },
  { label: 'Cake', value: '1 kg · eggless · pickup' },
  { label: 'On the cake', value: '“Happy Birthday Ammu”' },
  { label: 'Advance', value: `${formatInr(65000)} by UPI` },
];

const CAPTIONS = ['Chats get messy.', 'Send one link instead.', 'Every order lands complete.'];

const BURST = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const r = 90 + (i % 3) * 30;
  return {
    dx: Math.round(Math.cos(angle) * r),
    dy: Math.round(Math.sin(angle) * r * 0.7),
    c: ['pink', 'honey', 'pistachio', 'sky', 'cherry'][i % 5],
  };
});

/** How far through the scroll the story is at each beat (0 to 1). */
const TAGS_AT = [0.06, 0.12, 0.18];
const ROWS_AT = [0.62, 0.67, 0.72, 0.77];
const DONE_AT = 0.84;

function stageFor(p: number) {
  let s = 0;
  TAGS_AT.forEach((t) => p >= t && s++);
  ROWS_AT.forEach((t) => p >= t && s++);
  if (p >= DONE_AT) s++;
  return s;
}
const ALL = TAGS_AT.length + ROWS_AT.length + 1;

/**
 * Why a link beats a long chat, told as you scroll. The section stays on screen while three chat
 * mix-ups every home baker knows get their labels, crumple into the shop link, and one neat order
 * card comes out of it, ticking off each detail before a little sprinkle burst.
 *
 * The scroll position drives it (no timers). Without JavaScript, with reduced motion, or on a very
 * short screen it is a plain section showing the end of the story: the mix-ups crossed out and the
 * finished order beside them.
 */
export function ChatLosses() {
  const ref = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [stage, setStage] = useState(ALL);

  useEffect(() => {
    const section = ref.current;
    const box = stageRef.current;
    if (!section || !box || typeof window.matchMedia !== 'function' || typeof IntersectionObserver === 'undefined')
      return;
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 600px)');
    let frame = 0;
    let last = -1;

    const paint = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const run = rect.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, run > 0 ? -rect.top / run : 1));
      box.style.setProperty('--p', p.toFixed(4));
      const s = stageFor(p);
      if (s !== last) {
        last = s;
        setStage(s);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          window.addEventListener('scroll', schedule, { passive: true });
          window.addEventListener('resize', schedule);
          schedule();
        } else {
          window.removeEventListener('scroll', schedule);
          window.removeEventListener('resize', schedule);
        }
      },
      { rootMargin: '100px 0px' },
    );

    const apply = () => {
      if (motion.matches) {
        setLive(true);
        last = -1;
        io.observe(section);
        schedule();
      } else {
        io.disconnect();
        window.removeEventListener('scroll', schedule);
        box.style.removeProperty('--p');
        setLive(false);
        setStage(ALL);
      }
    };
    apply();
    motion.addEventListener?.('change', apply);
    return () => {
      motion.removeEventListener?.('change', apply);
      io.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  const tags = Math.min(stage, TAGS_AT.length);
  const rows = Math.max(0, Math.min(stage - TAGS_AT.length, ROWS_AT.length));
  const done = stage >= ALL;
  const caption = !live || done ? 2 : stage >= TAGS_AT.length + 1 ? 2 : stage >= TAGS_AT.length ? 1 : 0;

  return (
    <section ref={ref} data-live={live || undefined} className="bk-c2o relative z-[1]">
      <div className="bk-c2o-pin">
        <div className="mx-auto grid w-full max-w-[1200px] items-center gap-10 px-5 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div className="bk-rise flex min-w-0 flex-col gap-4">
            <Eyebrow>sound familiar?</Eyebrow>
            <h2 className={sectionTitle}>Chats are lovely for chatting. Not for keeping orders.</h2>
            <p className="bk-c2o-copy max-w-[500px] text-lg leading-[1.7] text-bk-cocoa">
              Dates get mixed up, the message for the cake is buried 40 messages up, and advances go unpaid.{' '}
              {BRAND_NAME} asks every customer the same questions, in the same order, so nothing slips.
            </p>
            <ol className="bk-c2o-steps mt-1 flex flex-wrap gap-x-5 gap-y-1" aria-hidden="true">
              {CAPTIONS.map((c, i) => (
                <li
                  key={c}
                  data-on={i <= caption || undefined}
                  className="flex items-center gap-2 font-hand text-[26px] leading-tight text-bk-umber/45"
                >
                  <span className="bk-c2o-dot h-2.5 w-2.5 rounded-full bg-bk-ink/15" />
                  {c}
                </li>
              ))}
            </ol>
          </div>

          <div
            ref={stageRef}
            className="bk-c2o-stage relative mx-auto h-[492px] w-full max-w-[460px] sm:h-[540px]"
            role="img"
            aria-label={`Three chat mix-ups, a wrong date, a lost cake message and an unpaid advance, fold into one shop link, ${sampleOrderLink()}, and come out as one complete order: this Saturday 4 to 6 PM, 1 kg eggless pickup, Happy Birthday Ammu on the cake, ${formatInr(65000)} advance by UPI, confirmed.`}
          >
            {LOST.map(({ line, tag, tone, shape, tilt }, i) => (
              <div
                key={line}
                aria-hidden="true"
                className={`bk-c2o-bubble absolute w-[88%] border-[2.5px] border-bk-ink bg-white px-4 py-3 shadow-[0_4px_0_var(--color-bk-ink)] ${shape}`}
                style={
                  {
                    top: `${i * 76}px`,
                    '--i': i,
                    '--fly': `${217 - i * 76}px`,
                    '--tilt': `${tilt}deg`,
                  } as CSSProperties
                }
              >
                <span className="bk-c2o-line text-[15px] leading-snug sm:text-base">&ldquo;{line}&rdquo;</span>
                <span
                  data-on={i < tags || undefined}
                  className={`bk-c2o-tag absolute -top-3 right-3 rounded-full px-3 py-1 text-[12.5px] font-extrabold ${tone}`}
                >
                  {tag}
                </span>
              </div>
            ))}

            <div
              aria-hidden="true"
              className="bk-c2o-link absolute top-[232px] left-1/2 z-[2] flex -translate-x-1/2 items-center gap-2 rounded-full border-[2.5px] border-bk-ink bg-bk-terra px-4 py-2 text-[14px] font-extrabold whitespace-nowrap text-white shadow-[0_4px_0_var(--color-bk-terra-deep)]"
            >
              <span className="h-2 w-2 rounded-full bg-bk-honey" />
              {sampleOrderLink()}
            </div>

            <div
              aria-hidden="true"
              className="bk-c2o-card absolute top-[282px] right-0 left-0 z-[1] mx-auto w-full max-w-[400px] rounded-[26px] border-[2.5px] border-bk-ink bg-white px-5 pt-4 pb-4 shadow-[0_6px_0_var(--color-bk-ink)] sm:top-[288px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-hand text-[24px] leading-none text-bk-terra">new order</span>
                <span className="rounded-full bg-bk-mint px-2.5 py-1 text-[11.5px] font-extrabold text-bk-mint-ink">
                  via {BRAND_NAME}
                </span>
              </div>
              <p className="bk-soft mt-1 font-bake text-[19px] leading-tight font-bold text-bk-ink">
                Chocolate truffle cake
              </p>
              <ul className="mt-2 flex flex-col">
                {ROWS.map(({ label, value }, i) => (
                  <li
                    key={label}
                    data-on={i < rows || undefined}
                    className="bk-c2o-row flex items-center gap-3 border-t border-dashed border-bk-ink/15 py-[7px] text-[13.5px] sm:text-[14px]"
                  >
                    <span className="bk-c2o-tick flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 border-bk-ink/25">
                      <Check className="h-3 w-3" strokeWidth={3.5} />
                    </span>
                    <span className="w-[86px] flex-none font-extrabold text-bk-umber">{label}</span>
                    <span className="min-w-0 text-bk-ink">{value}</span>
                  </li>
                ))}
              </ul>
              <span
                data-on={done || undefined}
                className="bk-c2o-stamp absolute -right-3 -bottom-4 rotate-[-8deg] rounded-full border-[2.5px] border-bk-mint-ink bg-bk-mint px-4 py-1.5 font-hand text-[24px] leading-none text-bk-mint-ink"
              >
                confirmed!
              </span>
              {live && done && (
                <span className="bk-burst pointer-events-none absolute right-6 bottom-2">
                  {BURST.map((b, i) => (
                    <span
                      key={i}
                      className="absolute h-[10px] w-[4px] rounded-full"
                      style={
                        {
                          background: `var(--color-bk-${b.c})`,
                          '--bk-dx': `${b.dx}px`,
                          '--bk-dy': `${b.dy}px`,
                          '--bk-rot': `${(i * 67) % 360}deg`,
                        } as CSSProperties
                      }
                    />
                  ))}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
