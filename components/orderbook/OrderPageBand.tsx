import Image from 'next/image';
import Link from 'next/link';
import { CalendarCheck, IndianRupee, SlidersHorizontal } from 'lucide-react';
import orderSheet from '@/public/landing/order-sheet.png';

const POINTS = [
  {
    icon: CalendarCheck,
    title: 'Only dates you can bake for',
    body: 'Notice days, closed days, cut-off times and sold-out dates are greyed out for them.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Cake options, priced as they pick',
    body: 'Weight, flavour, eggless and the message on the cake, with the price updating as they go.',
  },
  {
    icon: IndianRupee,
    title: 'Advance by UPI, straight to you',
    body: 'Once you confirm, they get a UPI link for the exact advance and pay from any UPI app, straight to your account.',
  },
];

/** The pink duplicate: what the customer sees, shown as the real order page on a phone. */
export function OrderPageBand({ sampleHref }: { sampleHref: string | null }) {
  return (
    <section aria-labelledby="page-title" className="ob-section ob-band-pink ob-on-light">
      <div className="ob-wrap grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="order-2 mx-auto w-full max-w-[19rem] lg:order-1 lg:max-w-[21rem]">
          <div className="rounded-[44px] bg-[var(--ob-ink)] p-[10px] shadow-[0_40px_80px_-40px_rgb(16_26_51/0.7)]">
            <div className="overflow-hidden rounded-[35px] bg-white">
              <Image
                src={orderSheet}
                alt="The order page on a phone: a celebration cake with weight, flavour and the message on the cake to pick, and Add to basket at ₹750"
                sizes="(min-width: 1024px) 336px, 304px"
                className="block h-auto w-full"
              />
            </div>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <h2 id="page-title" className="ob-h2">
            An order page your customers can’t get wrong.
          </h2>
          <ul className="mt-10 flex flex-col">
            {POINTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="grid grid-cols-[auto_1fr] gap-4 border-t-[1.5px] border-[var(--ob-pink-ink)]/25 py-5">
                <Icon className="mt-0.5 h-6 w-6 text-[var(--ob-blue)]" strokeWidth={2} aria-hidden="true" />
                <div>
                  <h3 className="ob-h3">{title}</h3>
                  <p className="mt-1 text-[var(--ob-pink-ink)]">{body}</p>
                </div>
              </li>
            ))}
          </ul>
          {sampleHref && (
            <Link href={sampleHref} className="ob-btn mt-6">
              Open the sample order page
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
