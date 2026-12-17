'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FREE_LAUNCH_NOTE, SHOW_PLAN_PRICES } from '@/lib/platform-plans';
import { ClaimLink } from '@/components/orderbook/ClaimLink';
import { SlipStack } from '@/components/orderbook/OrderSlip';

/**
 * The first screen, on the blue cover of the order book. The baker types their shop's name; the
 * top slip prints it as they type, and the claim form opens sign-up with it filled in.
 */
export function BookHero({ live, sampleHref }: { live: boolean; sampleHref: string | null }) {
  const [shop, setShop] = useState('');
  const printed = shop.trim() || 'Your shop name';

  return (
    <section aria-labelledby="hero-title" className="ob-band-blue relative overflow-hidden">
      <div className="ob-wrap grid items-center gap-14 pt-10 pb-20 md:pt-14 lg:min-h-[calc(100svh-76px)] lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:pb-24">
        <div className="flex flex-col items-start">
          <h1 id="hero-title" className="ob-display ob-enter text-[clamp(2.9rem,7.2vw,5.6rem)] text-white">
            The order book for home bakers.
          </h1>
          <p className="ob-lede ob-enter mt-6 text-[var(--ob-on-blue)]" style={{ ['--i' as string]: 1 }}>
            Customers pick the cake, the date and the message on your own link, then pay the advance by UPI once you
            confirm. You get one tidy slip for every order, not a long chat.
          </p>
          <div className="ob-enter mt-9 w-full" style={{ ['--i' as string]: 2 }}>
            <ClaimLink value={shop} onChange={setShop} live={live} />
          </div>
          <p className="ob-enter mt-7 text-[0.95rem] font-semibold text-white" style={{ ['--i' as string]: 3 }}>
            {FREE_LAUNCH_NOTE && !SHOW_PLAN_PRICES ? FREE_LAUNCH_NOTE : 'Free to start'} · 0% commission · No app download
          </p>
          {sampleHref && (
            <Link href={sampleHref} className="ob-link ob-enter mt-3 inline-flex min-h-11 items-center font-semibold text-[var(--ob-on-blue)] hover:text-white" style={{ ['--i' as string]: 4 }}>
              See a sample order page
            </Link>
          )}
        </div>
        <figure aria-label={`A new order slip for ${printed}: chocolate truffle cake, 1 kg, eggless, “Happy Birthday Ammu”`} className="ob-enter mx-auto w-full max-w-[30rem] lg:max-w-none" style={{ ['--i' as string]: 2 }}>
          <SlipStack shop={printed} write />
        </figure>
      </div>
    </section>
  );
}
