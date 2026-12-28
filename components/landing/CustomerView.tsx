import Link from 'next/link';
import { Wave, sectionTitle } from '@/components/landing/Decor';
import { OrderPhone } from '@/components/landing/Phones';
import { Drift } from '@/components/landing/Drift';

const FEATURES = [
  {
    title: 'Only dates you can bake for',
    body: 'Notice days, closed days, cut-off times and sold-out dates are greyed out for them.',
    tone: 'bg-bk-butter text-bk-honey-ink',
  },
  {
    title: 'Cake options, priced as they pick',
    body: 'Weight, flavour, eggless and the message on the cake, with the price updating as they go.',
    tone: 'bg-bk-rose-tint text-bk-rose-ink',
  },
  {
    title: 'Advance by UPI, straight to you',
    body: 'Once you confirm, they get a UPI link for the exact advance and pay from any UPI app, straight to your account.',
    tone: 'bg-bk-mint text-bk-mint-ink',
  },
];

/** What the customer sees: a drawn order page and three numbered points, on a bold brick-red band with drifting sprinkles. */
export function CustomerView({ sampleHref }: { sampleHref: string | null }) {
  return (
    <>
      <section className="relative z-[1] bk-clip bg-bk-brick">
        <Drift colors={['honey', 'pink', 'sugar']} flour="var(--color-bk-sugar)" />
        <div className="relative mx-auto flex max-w-[1200px] flex-wrap items-center gap-14 px-5 py-24 sm:px-6 lg:py-28">
          <div className="bk-rise flex min-w-0 flex-[1_1_340px] justify-center">
            <OrderPhone />
          </div>

          <div className="bk-rise flex min-w-0 flex-[1_1_460px] flex-col gap-[18px] text-bk-sugar">
            <h2 className={`${sectionTitle} !text-bk-sugar`}>A sweet, simple order page on any phone</h2>
            <ul className="mt-3 flex flex-col gap-6">
              {FEATURES.map(({ title, body, tone }, idx) => (
                <li key={title} className="flex items-start gap-4">
                  <span
                    aria-hidden="true"
                    className={`flex h-12 w-12 flex-none items-center justify-center rounded-full font-hand text-[26px] ${tone}`}
                  >
                    {idx + 1}
                  </span>
                  <div>
                    <h3 className="font-bake text-[21px] font-semibold text-white">{title}</h3>
                    <p className="mt-1.5 text-base leading-[1.7] text-bk-sugar">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
            {sampleHref && (
              <Link href={sampleHref} className="btn-quiet self-start">
                Try the sample order page
              </Link>
            )}
          </div>
        </div>
      </section>
      <Wave from="brick" to="butter" />
    </>
  );
}
