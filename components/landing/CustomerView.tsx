import Link from 'next/link';
import { ArrowRight, Cake, CalendarCheck, IndianRupee } from 'lucide-react';
import { PhoneFrame } from '@/components/landing/PhoneFrame';
import orderOptions from '@/public/landing/order-options.png';
import orderDates from '@/public/landing/order-dates.png';

const FEATURES = [
  {
    icon: CalendarCheck,
    title: 'Only dates you can bake for',
    body: 'Notice days, closed days, cut-off times and sold-out dates are greyed out for them.',
  },
  {
    icon: Cake,
    title: 'Cake options, priced as they pick',
    body: 'Weight, flavour, eggless and the message on the cake, with the price updating as they go.',
  },
  {
    icon: IndianRupee,
    title: 'Advance by UPI, straight to you',
    body: 'Once you confirm, they get a UPI link for the exact advance and pay from any UPI app, straight to your account.',
  },
];

/** High-contrast espresso showcase band for the customer ordering experience. */
export function CustomerView({ sampleHref }: { sampleHref: string | null }) {
  return (
    <section className="bg-espresso text-bone">
      <div className="mx-auto grid max-w-[1160px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.08fr] lg:items-center lg:py-28">
        <div className="reveal grid grid-cols-2 gap-4 sm:gap-6">
          <PhoneFrame
            src={orderOptions}
            alt="The order page: choosing cake weight, flavour and the message on the cake."
          />
          <PhoneFrame
            src={orderDates}
            alt="Checkout: picking pickup or delivery and a date, with closed and past-cut-off days greyed out."
            className="mt-10"
          />
        </div>

        <div className="reveal">
          <p className="font-mono text-[11px] tracking-[0.14em] text-brass uppercase">
            03 · The Customer Experience
          </p>
          <h2 className="font-heading mt-3 text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.02em] text-bone sm:text-[2.75rem]">
            What your <em className="font-normal italic text-brass">customers</em> see
          </h2>
          <p className="mt-4 max-w-[32rem] text-[16px] leading-[1.62] text-bone/75 sm:text-[17px]">
            A fast, calm order page that works on any phone, opened straight from your Instagram or WhatsApp.
          </p>

          <ul className="mt-8 divide-y divide-bone/12 border-y border-bone/12">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4 py-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brass" strokeWidth={1.6} aria-hidden="true" />
                <div>
                  <h3 className="font-heading text-xl font-semibold text-bone">{title}</h3>
                  <p className="mt-1 text-[15px] leading-[1.58] text-bone/75">{body}</p>
                </div>
              </li>
            ))}
          </ul>

          {sampleHref && (
            <Link
              href={sampleHref}
              className="editorial-link mt-7 inline-flex min-h-11 items-center gap-2 font-mono text-xs tracking-[0.1em] text-brass uppercase"
            >
              <span>Try the sample order page</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
