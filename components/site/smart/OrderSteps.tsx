'use client';

import { useEffect, useRef, useState } from 'react';
import { Kicker } from '@/components/site/smart/Kicker';

const two = (n: number) => String(n).padStart(2, '0');

/**
 * "How ordering works" as a timeline. On wide screens the left side stays put with a big step
 * number (01 / 04) that rolls over as you scroll, while a line on the right fills and the step in
 * the middle of the screen turns dark. On phones it is the same list, short. Calm shops and
 * visitors who ask for less motion see every step dark, with nothing moving.
 */
export function OrderSteps({ steps }: { steps: { label: string; title: string }[] }) {
  const listRef = useRef<HTMLOListElement | null>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [still, setStill] = useState(false);
  const [active, setActive] = useState(0);
  const [fill, setFill] = useState(0);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (list.closest('[data-motion="calm"]') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setStill(true);
      return;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      const mid = window.innerHeight * 0.55;
      const rect = list.getBoundingClientRect();
      setFill(rect.height > 0 ? Math.min(1, Math.max(0, (mid - rect.top) / rect.height)) : 0);
      let current = 0;
      itemRefs.current.forEach((item, i) => {
        if (item && item.getBoundingClientRect().top < mid) current = i;
      });
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const shown = still ? steps.length - 1 : active;
  return (
    <section className="sm-steps" aria-labelledby="sm-steps-title" data-testid="order-steps">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-12 md:gap-8 md:py-24">
        <div className="md:col-span-5">
          <div className="md:sticky md:top-28">
            <Kicker>How ordering works</Kicker>
            <h2 id="sm-steps-title" className="sm-title mt-3">
              From your basket <em>to your table.</em>
            </h2>
            <div className="mt-8 hidden md:block" aria-hidden>
              <div className="flex items-end gap-3">
                <span className="sm-count">
                  <span key={shown} className="sm-count-digits">
                    {two(shown + 1)}
                  </span>
                </span>
                <span className="font-display pb-3 text-2xl text-ink/70">/ {two(steps.length)}</span>
              </div>
              <div className="mt-3 h-px w-64 bg-ink/20">
                <div className="h-px bg-ink transition-[width] duration-300" style={{ width: `${((shown + 1) / steps.length) * 100}%` }} />
              </div>
            </div>
          </div>
        </div>
        <ol ref={listRef} className="sm-timeline md:col-span-7">
          <span aria-hidden className="sm-timeline-line">
            <span className="sm-timeline-fill" style={{ transform: `scaleY(${still ? 1 : fill})` }} />
          </span>
          {steps.map((step, i) => (
            <li
              key={step.label}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              className={`sm-step ${i <= shown ? 'is-done' : ''} ${i === shown || still ? 'is-active' : ''}`}
            >
              <span aria-hidden className="sm-step-dot" />
              <p className="sm-step-num">
                {two(i + 1)} · {step.label}
              </p>
              <h3 className="sm-step-title">{step.title}</h3>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
