'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, Star } from 'lucide-react';
import { NumberTicker } from '@/components/ui/NumberTicker';
import { formatInr } from '@/lib/format';
import { PLATFORM_PLANS, yearlyPerMonthPaise, yearlySavingPaise, type PlatformPlan } from '@/lib/platform-plans';

/** Bow colours, one per cake box, in plan order. */
const BOWS = ['var(--color-bk-sky)', 'var(--color-bk-terra)', 'var(--color-bk-honey)'];

/** Sprinkles that burst out of the switch when a baker picks yearly. */
const BURST = [
  { dx: -70, dy: -40, c: 'pink' },
  { dx: -46, dy: -62, c: 'honey' },
  { dx: -12, dy: -74, c: 'sky' },
  { dx: 22, dy: -70, c: 'pistachio' },
  { dx: 54, dy: -56, c: 'terra' },
  { dx: 76, dy: -30, c: 'pink' },
  { dx: -78, dy: 6, c: 'sky' },
  { dx: 80, dy: 8, c: 'honey' },
  { dx: -52, dy: 40, c: 'pistachio' },
  { dx: 48, dy: 42, c: 'pink' },
  { dx: -14, dy: 52, c: 'terra' },
  { dx: 16, dy: 56, c: 'sky' },
];

function Bow({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 80 34" aria-hidden="true" className="absolute -top-[22px] left-[calc(50%-38px)] w-[76px]">
      <path
        d="M40 20 C28 2 6 4 10 18 C12 28 30 26 40 20 C50 26 68 28 70 18 C74 4 52 2 40 20 Z"
        fill={color}
        stroke="var(--color-bk-ink)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="40" cy="20" r="6" fill={color} stroke="var(--color-bk-ink)" strokeWidth="2.5" />
    </svg>
  );
}

function PriceLine({ plan, yearly }: { plan: PlatformPlan; yearly: boolean }) {
  const free = plan.yearlyPaise === null;
  const showYearly = yearly && !free;
  const amount = showYearly ? (plan.yearlyPaise as number) : plan.monthlyPaise;
  return (
    <div className="flex flex-col gap-1">
      <p className="flex flex-wrap items-baseline gap-x-2 font-bake text-[2.75rem] leading-tight font-bold">
        <NumberTicker value={amount} format={formatInr} durationMs={420} />
        <span className="font-cosy text-[15px] font-bold text-bk-cocoa">
          {free ? 'always free' : showYearly ? '/ year' : '/ month'}
        </span>
      </p>
      {!free && (
        <p className="min-h-[2.75rem] text-[14px] leading-snug text-bk-umber">
          {showYearly ? (
            <>
              About {formatInr(yearlyPerMonthPaise(plan))} a month. You save{' '}
              <span className="font-extrabold text-bk-mint-ink">{formatInr(yearlySavingPaise(plan))}</span>. GST
              included.
            </>
          ) : (
            'Billed monthly. GST included.'
          )}
        </p>
      )}
      {free && <p className="min-h-[2.75rem] text-[14px] leading-snug text-bk-umber">No card, no time limit.</p>}
    </div>
  );
}

function BillingSwitch({ yearly, onChange }: { yearly: boolean; onChange: (next: boolean) => void }) {
  const [burst, setBurst] = useState(0);
  const flip = (next: boolean) => {
    if (next === yearly) return;
    if (next) setBurst((n) => n + 1);
    onChange(next);
  };
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 font-cosy text-[17px] font-extrabold">
      <button
        type="button"
        onClick={() => flip(false)}
        className={yearly ? 'text-bk-umber' : 'text-bk-ink'}
        tabIndex={-1}
        aria-hidden="true"
      >
        Monthly
      </button>
      <span className="relative inline-flex">
        <button
          type="button"
          role="switch"
          aria-checked={yearly}
          aria-label="Pay yearly, about 2 months free"
          onClick={() => flip(!yearly)}
          className="bk-switch relative h-[38px] w-[70px] rounded-full border-[2.5px] border-bk-ink shadow-[0_4px_0_var(--color-bk-ink)] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-bk-terra"
          style={{ background: yearly ? 'var(--color-bk-terra)' : 'var(--color-bk-cream)' }}
        >
          <span
            aria-hidden="true"
            className="bk-switch-knob absolute top-[3px] left-[3px] h-[27px] w-[27px] rounded-full border-[2.5px] border-bk-ink bg-white"
            style={{ transform: yearly ? 'translateX(32px)' : 'translateX(0)' }}
          />
        </button>
        {burst > 0 && (
          <span key={burst} aria-hidden="true" className="bk-burst pointer-events-none absolute top-1/2 left-1/2">
            {BURST.map((b, i) => (
              <span
                key={i}
                className="absolute h-[9px] w-[4px] rounded-full"
                style={
                  {
                    background: `var(--color-bk-${b.c})`,
                    '--bk-dx': `${b.dx}px`,
                    '--bk-dy': `${b.dy}px`,
                    '--bk-rot': `${(i * 67) % 360}deg`,
                  } as React.CSSProperties
                }
              />
            ))}
          </span>
        )}
      </span>
      <button
        type="button"
        onClick={() => flip(true)}
        className={yearly ? 'text-bk-ink' : 'text-bk-umber'}
        tabIndex={-1}
        aria-hidden="true"
      >
        Yearly
      </button>
      <span className="rounded-full bg-bk-honey px-3 py-1 font-hand text-xl leading-none text-bk-ink [transform:rotate(-4deg)]">
        2 months free
      </span>
    </div>
  );
}

/** The plan cake boxes with a monthly / yearly switch above them. */
export function PricingPlans() {
  const [yearly, setYearly] = useState(false);
  return (
    <div className="flex flex-col gap-10">
      <BillingSwitch yearly={yearly} onChange={setYearly} />
      <ul className="bk-stagger grid items-stretch gap-7 pt-6 [grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))]">
        {PLATFORM_PLANS.map((plan, i) => (
          <li
            key={plan.name}
            className={`bk-rise bk-card relative flex flex-col gap-3.5 rounded-[32px] border-[2.5px] border-bk-ink px-[26px] pt-[34px] pb-[22px] ${
              plan.highlight
                ? 'bg-bk-blush shadow-[0_8px_0_var(--color-bk-ink)] lg:-translate-y-5'
                : 'bg-white shadow-[0_6px_0_var(--color-bk-ink)]'
            }`}
          >
            <Bow color={BOWS[i % BOWS.length]} />
            {plan.highlight && (
              <span className="absolute top-[18px] right-[18px] flex items-center gap-1 rounded-full bg-bk-honey px-3 py-1.5 font-hand text-xl leading-none [transform:rotate(6deg)]">
                <Star aria-hidden="true" className="h-4 w-4 fill-bk-ink" strokeWidth={0} />
                most popular
              </span>
            )}
            <h3 className="bk-soft font-bake text-[28px] font-bold">{plan.name}</h3>
            <p className="text-[15px] text-bk-cocoa">{plan.who}</p>
            <PriceLine plan={plan} yearly={yearly} />
            <ul className="flex flex-col gap-2.5 text-[15px]">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-[2px] grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 border-bk-ink bg-bk-mint"
                  >
                    <Check className="h-3 w-3 text-bk-ink" strokeWidth={3.5} />
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <hr className="mt-auto border-t-2 border-dashed border-bk-ink/20" />
            <Link href="/signup" className={`w-full ${plan.highlight ? 'btn-main' : 'btn-quiet'}`}>
              Start free
            </Link>
            <p className="text-center text-[13px] leading-snug text-bk-umber">{plan.footnote}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
