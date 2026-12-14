import Link from 'next/link';
import { Eyebrow, Wave, sectionTitle } from '@/components/landing/Decor';
import { formatInr } from '@/lib/format';
import { PLATFORM_PLANS, yearlySavingPaise } from '@/lib/platform-plans';

/** Bow colours, one per cake box, in plan order. */
const BOWS = ['var(--color-bk-sky)', 'var(--color-bk-terra)', 'var(--color-bk-honey)'];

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

/** Plans drawn as cake boxes tied with bows, on a mint band. */
export function Pricing() {
  return (
    <>
      <section id="pricing" className="relative z-[1] scroll-mt-20 bg-bk-mint px-5 pt-20 pb-24 sm:px-6 lg:pt-24 lg:pb-28">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-12">
          <div className="bk-rise flex max-w-[680px] flex-col gap-2.5">
            <Eyebrow>pricing</Eyebrow>
            <h2 className={sectionTitle}>Start free. Pay when it&apos;s working for you.</h2>
            <p className="text-lg text-bk-pine">No commission on any order. Customers pay you directly by UPI.</p>
          </div>

          <ul className="bk-stagger grid items-stretch gap-7 pt-6 [grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))]">
            {PLATFORM_PLANS.map((plan, i) => (
              <li
                key={plan.name}
                className={`bk-rise bk-card relative flex flex-col gap-3.5 rounded-[32px] border-[2.5px] border-bk-ink px-[26px] pt-[34px] pb-[26px] shadow-[0_6px_0_var(--color-bk-ink)] ${
                  plan.highlight ? 'bg-bk-blush' : 'bg-white'
                }`}
              >
                <Bow color={BOWS[i % BOWS.length]} />
                {plan.highlight && (
                  <span className="absolute top-[18px] right-[18px] rounded-full bg-bk-honey px-3 py-1.5 font-hand text-xl leading-none [transform:rotate(6deg)]">
                    most popular
                  </span>
                )}
                <h3 className="bk-soft font-bake text-[28px] font-bold">{plan.name}</h3>
                <p className="text-[15px] text-bk-cocoa">{plan.who}</p>
                <div className="flex flex-col gap-1">
                  <p className="flex flex-wrap items-baseline gap-x-2 font-bake text-[2.5rem] leading-tight font-bold">
                    <span>{formatInr(plan.monthlyPaise)}</span>
                    <span className="font-cosy text-[15px] font-bold text-bk-cocoa">
                      {plan.yearlyPaise === null ? 'always free' : 'a month, GST included'}
                    </span>
                  </p>
                  {plan.yearlyPaise !== null && (
                    <p className="text-[15px] text-bk-cocoa">
                      or <span className="font-extrabold text-bk-ink">{formatInr(plan.yearlyPaise)}</span> a year, GST
                      included. Save {formatInr(yearlySavingPaise(plan))}.
                    </p>
                  )}
                </div>
                <ul className="flex flex-col gap-2.5 text-[15px]">
                  {plan.features.map((feature) => (
                    <li key={feature.label} className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                      <span>{feature.label}</span>
                      <span className="font-extrabold">{feature.value}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/signup" className={`mt-auto w-full ${plan.highlight ? 'btn-main' : 'btn-quiet'}`}>
                  Start free
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Wave from="mint" to="cream" />
    </>
  );
}
