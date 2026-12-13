import Link from 'next/link';
import { Check } from 'lucide-react';

const PLANS = [
  {
    name: 'Free',
    price: <span>₹0</span>,
    note: 'to start',
    who: 'For trying it out with your regular customers.',
    features: [
      'Your own order page and link',
      'Kitchen board and daily bake list',
      'UPI links for advances',
      'Up to 20 orders a month',
    ],
    highlight: false,
  },
  {
    name: 'Home Baker',
    price: <span className="text-xl sm:text-2xl">Early access</span>,
    note: 'free in beta',
    who: 'For bakers taking orders every week.',
    features: ['Everything in Free', 'Unlimited orders', 'Custom-cake quotes with advances'],
    highlight: true,
  },
  {
    name: 'Pro',
    price: <span className="text-xl sm:text-2xl">Custom</span>,
    note: 'for bakeries and cafés',
    who: 'For shops that want a full website.',
    features: ['Everything in Home Baker', 'A full branded website in your chosen design', 'Showcase home page with smooth page changes'],
    highlight: false,
  },
];

/** Three plans. Prices not decided yet stay as visible placeholders. */
export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-6 bg-mint">
      <div className="mx-auto max-w-[1120px] px-5 py-18 sm:px-8 lg:py-28">
        <h2 className="font-heading text-[1.875rem] leading-[1.12] font-semibold tracking-[-0.01em] sm:text-[2.375rem]">
          Start free. Pay when it&apos;s working for you
        </h2>
        <p className="mt-4 max-w-[34rem] text-[17px] leading-[1.55] sm:text-lg">
          No commission on any order. Customers pay you directly by UPI.
        </p>
        <ul className="mt-10 grid gap-5 lg:grid-cols-3 lg:items-stretch">
          {PLANS.map((plan) => (
            <li
              key={plan.name}
              className={`flex h-full flex-col rounded-3xl p-6 ${
                plan.highlight ? 'sticker bg-cinnamon' : 'border border-sign/15 bg-white'
              }`}
            >
              <h3 className="font-heading text-2xl font-semibold">{plan.name}</h3>
              <p className={`mt-1 text-[15px] ${plan.highlight ? '' : 'text-steel'}`}>{plan.who}</p>
              <p className="mt-5 text-[15px] tabular-nums">
                <span className="font-heading text-[2rem] font-semibold tabular-nums">{plan.price}</span>{' '}
                <span className={plan.highlight ? '' : 'text-steel'}>{plan.note}</span>
              </p>
              <ul className="mt-5 flex-1 space-y-2.5">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex gap-2 text-[15px] leading-[1.45] tabular-nums">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-sienna" strokeWidth={2} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className={`mt-6 ${plan.highlight ? 'btn-main' : 'btn-quiet'}`}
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
