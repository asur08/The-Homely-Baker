import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { sampleOrderLink } from '@/lib/brand';
import { HeroChat } from '@/components/landing/HeroChat';

/** First screen: editorial serif headline, single primary CTA, and the live order ledger. */
export function Hero({ sampleHref }: { sampleHref: string | null }) {
  return (
    <section className="paper-grain relative border-b border-sign/12">
      <div className="mx-auto grid max-w-[1160px] items-center gap-12 px-5 pt-10 pb-20 sm:px-8 lg:grid-cols-[1.06fr_1fr] lg:gap-16 lg:pt-16 lg:pb-28">
        <div>
          <p className="inline-flex items-center gap-2.5 border border-sign/15 bg-ivory px-3 py-1 font-mono text-[11px] font-medium tracking-[0.14em] text-steel uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-sienna" aria-hidden="true" />
            <span>Kochi Home Bakeries · Pre-Order Ledger</span>
          </p>

          <h1 className="font-heading mt-6 text-[2.75rem] leading-[0.98] font-semibold tracking-[-0.025em] text-sign sm:text-[3.75rem] lg:text-[4.35rem]">
            Your cake orders, <em className="font-normal italic text-sienna">out of the chat</em> and into one link
          </h1>

          <p className="mt-6 max-w-[34rem] text-[16px] leading-[1.62] text-steel sm:text-[17px]">
            Customers pick a date and choose the cake. You get every order on one board, with the date, flavour and
            message already filled in, and they pay the advance by UPI once you confirm.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link href="/signup" className="btn-main group">
              <span>Start free</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
            <Link href={sampleHref ?? '/themes'} className="btn-quiet">
              {sampleHref ? 'See a sample order page' : 'See the shop designs'}
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-sign/12 pt-5 font-mono text-xs text-steel">
            <span>Free to start</span>
            <span aria-hidden="true" className="text-brass">·</span>
            <span>0% commission</span>
            <span aria-hidden="true" className="text-brass">·</span>
            <span>No app download</span>
          </div>
        </div>

        <HeroChat orderLink={sampleOrderLink()} />
      </div>
    </section>
  );
}
