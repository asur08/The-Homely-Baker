import Link from 'next/link';
import { CalendarCheck, Cake, IndianRupee, Languages } from 'lucide-react';
import { PhoneFrame } from '@/components/landing/PhoneFrame';
import orderOptions from '@/public/landing/order-options.png';
import orderDates from '@/public/landing/order-dates.png';

const FEATURES = [
  { icon: CalendarCheck, title: 'Only dates you can bake for', body: 'Notice days, closed days, cut-off times and sold-out dates are greyed out for them.' },
  { icon: Cake, title: 'Cake options, priced as they pick', body: 'Weight, flavour, eggless and the message on the cake, with the price updating as they go.' },
  { icon: IndianRupee, title: 'Advance by UPI, straight to you', body: 'Once you confirm, they get a UPI link for the exact advance and pay from any UPI app, straight to your account.' },
  { icon: Languages, title: 'Malayalam or English', body: 'One tap switches the page language.' },
];

/** The customer's side, shown with real screens from the order page. */
export function CustomerView({ sampleHref }: { sampleHref: string | null }) {
  return (
    <section className="bg-glass">
      <div className="mx-auto grid max-w-[1120px] gap-12 px-5 py-18 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:py-28">
        <div className="reveal grid grid-cols-2 gap-4 sm:gap-6">
          <PhoneFrame src={orderOptions} alt="The order page: choosing cake weight, flavour and the message on the cake." />
          <PhoneFrame
            src={orderDates}
            alt="Checkout: picking pickup or delivery and a date, with closed and past-cut-off days greyed out."
            className="mt-10"
          />
        </div>
        <div className="reveal">
          <h2 className="font-heading text-[2.125rem] leading-[1.05] font-extrabold tracking-[-0.02em] sm:text-[2.875rem]">
            What your customers see
          </h2>
          <p className="mt-4 max-w-[32rem] text-[17px] leading-[1.55] text-steel sm:text-lg">
            A fast, simple order page that works on any phone, opened straight from your Instagram or WhatsApp.
          </p>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <li key={title}>
                <Icon className="h-6 w-6 text-cardamom" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="mt-2 font-heading text-lg font-extrabold">{title}</h3>
                <p className="mt-1 text-[15px] leading-[1.55] text-steel">{body}</p>
              </li>
            ))}
          </ul>
          {sampleHref && (
            <Link href={sampleHref} className="mt-8 inline-block font-semibold underline decoration-cardamom decoration-2 underline-offset-4">
              Try the sample order page
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
