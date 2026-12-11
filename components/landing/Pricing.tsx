import Link from 'next/link';
import { Check } from 'lucide-react';

/** Values Anand has not confirmed yet: shown marked, never as real numbers. */
function Placeholder({ children }: { children: string }) {
  return (
    <span data-placeholder className="rounded bg-cinnamon/50 px-1 underline decoration-dashed decoration-sign/40 underline-offset-4">
      {children}
    </span>
  );
}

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
      <Placeholder key="limit">[Up to 20 orders a month]</Placeholder>,
    ],
    highlight: false,
  },
  {
    name: 'Home Baker',
    price: <Placeholder>[Price coming soon]</Placeholder>,
    note: 'a month',
    who: 'For bakers taking orders every week.',
    features: ['Everything in Free', 'Unlimited orders', 'Custom-cake quotes with advances'],
    highlight: true,
  },
  {
    name: 'Pro',
    price: <Placeholder>[Price coming soon]</Placeholder>,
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
        <h2 className="font-heading text-[1.875rem] leading-[1.1] font-extrabold sm:text-[2.375rem]">
          Start free. Pay when it&apos;s working for you.
        </h2>
        <p className="mt-4 max-w-[34rem] text-[17px] leading-[1.55] sm:text-lg">
          No commission on any order. Customers pay you directly by UPI.
        </p>
        <ul className="mt-10 grid gap-5 lg:grid-cols-3 lg:items-start">
          {PLANS.map((plan) => (
            <li
              key={plan.name}
              className={`flex flex-col rounded-3xl p-6 ${
                plan.highlight ? 'sticker bg-cinnamon' : 'border border-sign/15 bg-white'
              }`}
            >
              <h3 className="font-heading text-2xl font-extrabold">{plan.name}</h3>
              <p className={`mt-1 text-[15px] ${plan.highlight ? '' : 'text-steel'}`}>{plan.who}</p>
              <p className="mt-5 text-[15px]">
                <span className="font-heading text-[2rem] font-extrabold [&_[data-placeholder]]:text-xl">{plan.price}</span>{' '}
                <span className={plan.highlight ? '' : 'text-steel'}>{plan.note}</span>
              </p>
              <ul className="mt-5 space-y-2.5">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex gap-2 text-[15px] leading-[1.45]">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-sienna" strokeWidth={2.5} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className={`mt-6 rounded-full px-5 py-3 text-center text-[15px] font-semibold ${
                  plan.highlight ? 'border-2 border-sign bg-white' : 'border-2 border-sign/80'
                }`}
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
