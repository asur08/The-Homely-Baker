import type { CSSProperties, ReactNode } from 'react';
import { sampleOrderLink } from '@/lib/brand';
import { Cupcake, Wave, sectionTitle } from '@/components/landing/Decor';
import { StepRail } from '@/components/landing/StepRail';
import { Drift } from '@/components/landing/Drift';

const ink = 'var(--color-bk-ink)';

const STEPS: { title: string; body: string; tint: string; icon: ReactNode }[] = [
  {
    title: 'Set up your shop in about 5 minutes',
    body: 'Add your shop name, WhatsApp number, UPI ID, notice days and your first items (up to 10 to start).',
    tint: 'bg-bk-butter',
    icon: (
      <svg viewBox="0 0 48 48" aria-hidden="true" className="h-[38px] w-[38px]" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round">
        <rect x="12" y="18" width="24" height="12" rx="6" fill="var(--color-bk-crust)" />
        <path d="M4 24 L12 24 M36 24 L44 24" />
      </svg>
    ),
  },
  {
    title: 'Share your link where customers already are',
    body: 'Add it to your Instagram bio and send it in WhatsApp replies. Customers order without downloading anything.',
    tint: 'bg-bk-mint',
    icon: (
      <svg viewBox="0 0 48 48" aria-hidden="true" className="h-9 w-9" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <rect x="14" y="4" width="20" height="40" rx="6" fill="#fff" />
        <path d="M21 38 L27 38" />
        <path d="M19 16 Q24 22 29 16" stroke="var(--color-bk-terra)" />
      </svg>
    ),
  },
  {
    title: 'Orders land on your board with a ding',
    body: 'Each one arrives with the date, slot, flavour and message filled in. Mark it paid, baking or ready.',
    tint: 'bg-bk-rose-tint',
    icon: (
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        className="bk-wiggle h-9 w-9 origin-[50%_10%]"
        style={{ '--bk-dur': '1.2s' } as CSSProperties}
        fill="none"
        stroke={ink}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 34 C12 20 14 10 24 10 C34 10 36 20 36 34 Z" fill="var(--color-bk-honey)" />
        <path d="M8 34 L40 34" />
        <path d="M20 40 Q24 44 28 40" />
      </svg>
    ),
  },
];

/** Three rounded step cards on a bold pink frosting band with drifting sprinkles, joined by a line a cherry draws as the page scrolls (`StepRail`). */
export function HowItWorks() {
  const link = sampleOrderLink();

  return (
    <>
      <Wave from="cream" to="pink" />
      <section className="relative z-[1] bk-clip bg-bk-pink px-5 pt-20 pb-24 sm:px-6 lg:pt-24 lg:pb-28">
        <Drift colors={['honey', 'sugar', 'cherry']} />
        <div className="relative mx-auto flex max-w-[1200px] flex-col gap-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="bk-rise flex min-w-0 flex-[1_1_480px] flex-col gap-2.5">
              <h2 className={sectionTitle}>From sign-up to your first order in three easy steps</h2>
            </div>
            <Cupcake className="w-[110px]" />
          </div>

          <StepRail className="grid gap-7 pl-10 lg:grid-cols-3 lg:pt-12 lg:pl-0">
            {STEPS.map(({ title, body, tint, icon }, idx) => (
              <li
                key={title}
                className="bk-rise bk-step bk-card flex flex-col gap-4 rounded-[32px] bg-white p-8 shadow-[0_22px_44px_-24px_rgba(59,34,24,0.45)]"
              >
                <div className="flex items-center justify-between">
                  <span className={`flex h-16 w-16 items-center justify-center rounded-full ${tint}`}>{icon}</span>
                  <span className="bk-step-num inline-flex overflow-hidden font-hand text-[30px] leading-[1.15] text-bk-terra">
                    <span className="inline-block">step {idx + 1}</span>
                  </span>
                </div>
                <h3 className="bk-soft font-bake text-2xl leading-tight font-semibold">{title}</h3>
                <p className="text-base leading-[1.7] text-bk-cocoa">{body}</p>
                {idx === 1 && (
                  <p className="self-start rounded-full bg-bk-rose-tint px-3.5 py-2 text-sm font-extrabold break-all text-bk-rose-ink">
                    {link}
                  </p>
                )}
              </li>
            ))}
          </StepRail>
        </div>
      </section>
      <Wave from="pink" to="brick" />
    </>
  );
}
