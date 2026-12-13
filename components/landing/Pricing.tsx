import Link from 'next/link';
import { Check } from 'lucide-react';

const PLANS = [
  {
    name: 'Free',
    code: 'EDITION 01',
    price: <span>₹0</span>,
    note: 'to start',
    who: 'For trying it out with your regular customers.',
    features: [
      { label: 'Order page & link', value: 'Included' },
      { label: 'Kitchen board & bake list', value: 'Included' },
      { label: 'UPI links for advances', value: '0% fee' },
      { label: 'Monthly orders', value: 'Up to 20' },
    ],
    highlight: false,
  },
  {
    name: 'Home Baker',
    code: 'RECOMMENDED',
    price: <span className="text-2xl sm:text-[1.75rem]">Early access</span>,
    note: 'free in beta',
    who: 'For bakers taking orders every week.',
    features: [
      { label: 'Everything in Free', value: 'Included' },
      { label: 'Monthly orders', value: 'Unlimited' },
      { label: 'Custom-cake quotes & advances', value: 'Included' },
    ],
    highlight: true,
  },
  {
    name: 'Pro',
    code: 'ATELIER',
    price: <span className="text-2xl sm:text-[1.75rem]">Custom</span>,
    note: 'for bakeries and cafés',
    who: 'For shops that want a full website.',
    features: [
      { label: 'Everything in Home Baker', value: 'Included' },
      { label: 'Full branded storefront', value: '12 editions' },
      { label: 'Showcase home & smooth transitions', value: 'Included' },
    ],
    highlight: false,
  },
];

/** Architectural membership ledger inspired by printed bakery receipts and dot-leader menus. */
export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-6 border-y border-sign/12 bg-cinnamon">
      <div className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-[40rem]">
          <p className="font-mono text-[11px] tracking-[0.14em] text-steel uppercase">
            06 · Membership Ledger
          </p>
          <h2 className="font-heading mt-3 text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.02em] text-sign sm:text-[2.75rem]">
            Start free. Pay when it&apos;s <em className="font-normal italic text-sienna">working</em> for you
          </h2>
          <p className="mt-4 max-w-[34rem] text-[16px] leading-[1.6] text-steel sm:text-[17px]">
            No commission on any order. Customers pay you directly by UPI.
          </p>
        </div>

        <ul className="mt-10 grid gap-5 lg:grid-cols-3 lg:items-stretch">
          {PLANS.map((plan) => (
            <li
              key={plan.name}
              className={`flex h-full flex-col justify-between rounded border p-6 sm:p-7 ${
                plan.highlight
                  ? 'border-brass/40 bg-espresso text-bone shadow-[0_24px_48px_-24px_rgba(24,19,16,0.4)]'
                  : 'border-sign/15 bg-ivory text-sign'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 border-b pb-3 border-current/12">
                  <span className={`font-mono text-[10px] tracking-[0.14em] uppercase ${plan.highlight ? 'text-brass' : 'text-steel'}`}>
                    {plan.code}
                  </span>
                  {plan.highlight && (
                    <span className="rounded border border-brass/40 px-2 py-0.5 font-mono text-[10px] tracking-[0.1em] text-brass uppercase">
                      Most Popular
                    </span>
                  )}
                </div>

                <h3 className="font-heading mt-5 text-3xl font-semibold tracking-tight">{plan.name}</h3>
                <p className={`mt-1.5 text-[14.5px] leading-relaxed ${plan.highlight ? 'text-bone/75' : 'text-steel'}`}>
                  {plan.who}
                </p>

                <p className="mt-6 flex items-baseline gap-2 border-y border-current/12 py-4 tabular-nums">
                  <span className="font-heading text-[2.25rem] leading-none font-semibold tabular-nums">
                    {plan.price}
                  </span>
                  <span className={`font-mono text-xs uppercase tracking-[0.06em] ${plan.highlight ? 'text-bone/70' : 'text-steel'}`}>
                    {plan.note}
                  </span>
                </p>

                <ul className="mt-5 space-y-2.5 text-[14px]">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-baseline gap-2 leading-[1.45]">
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${plan.highlight ? 'text-brass' : 'text-sienna'}`}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span className="shrink-0">{feature.label}</span>
                      <span
                        aria-hidden="true"
                        className="min-w-2 flex-1 -translate-y-1 border-b border-dotted border-current/25"
                      />
                      <span className={`shrink-0 font-mono text-[11px] tabular-nums ${plan.highlight ? 'text-brass' : 'text-steel'}`}>
                        {feature.value}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/signup"
                className={`mt-8 w-full ${plan.highlight ? 'btn-main' : 'btn-quiet'}`}
              >
                Start free
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
