import Link from 'next/link';
import { sampleOrderLink } from '@/lib/brand';
import { HeroChat } from '@/components/landing/HeroChat';

/** First screen: the promise, one main action, and the chat turning into an order. */
export function Hero({ sampleHref }: { sampleHref: string | null }) {
  return (
    <section className="mx-auto grid max-w-[1120px] items-center gap-10 px-5 pt-6 pb-18 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pt-12 lg:pb-28">
      <div>
        <h1 className="font-heading text-[2.75rem] leading-[0.98] font-extrabold tracking-[-0.025em] sm:text-6xl lg:text-[4.75rem]">
          Your cake orders, out of the chat and into one link.
        </h1>
        <p className="mt-6 max-w-[34rem] text-[17px] leading-[1.55] text-steel sm:text-lg">
          Customers pick a date and choose the cake. You get every order on one board, with the date, flavour and
          message already filled in, and they pay the advance by UPI once you confirm.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/signup" className="btn-sticker rounded-full bg-cardamom px-6 py-3.5 text-base font-semibold text-white">
            Start free
          </Link>
          <Link
            href={sampleHref ?? '/themes'}
            className="rounded-full border-2 border-sign bg-white px-6 py-3 text-base font-semibold"
          >
            {sampleHref ? 'See a sample order page' : 'See the shop designs'}
          </Link>
        </div>
        <p className="mt-5 text-sm text-steel">Free to start. No commission on your orders. No app for customers to download.</p>
      </div>
      <HeroChat orderLink={sampleOrderLink()} />
    </section>
  );
}
