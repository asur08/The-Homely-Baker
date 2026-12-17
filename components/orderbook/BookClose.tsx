'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BRAND_NAME } from '@/lib/brand';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';
import { ClaimLink } from '@/components/orderbook/ClaimLink';
import { Mark } from '@/components/orderbook/BookNav';

const footerLink = 'ob-link inline-flex min-h-11 items-center text-[var(--ob-on-blue)] hover:text-white';

/** The back cover: claim a link once more, then the footer with the real links. */
export function BookClose({ live }: { live: boolean }) {
  const [shop, setShop] = useState('');

  return (
    <div className="ob-band-blue">
      <section aria-labelledby="close-title" className="ob-wrap grid items-end gap-12 pt-28 pb-24 lg:grid-cols-[1.1fr_0.9fr] lg:pt-36">
        <h2 id="close-title" className="ob-display text-[clamp(2.6rem,6vw,4.8rem)] text-white">
          Your first slip is one link away.
        </h2>
        <div className="flex flex-col gap-5">
          <ClaimLink value={shop} onChange={setShop} live={live} />
          <p className="text-[var(--ob-on-blue)]">
            Rather look first?{' '}
            <Link href="/signup" className="ob-link font-semibold text-white">
              Start free
            </Link>{' '}
            and walk through the set-up.
          </p>
        </div>
      </section>
      <footer className="border-t border-white/15">
        <div className="ob-wrap flex flex-col gap-5 py-10 lg:flex-row lg:items-center lg:justify-between">
          <p className="inline-flex items-center gap-2.5 font-[family-name:var(--ob-display)] text-[1.2rem] font-extrabold text-white">
            <Mark className="h-7 w-7" />
            {BRAND_NAME}
          </p>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 text-[15px] font-semibold">
            <Link href="/explore" className={footerLink}>
              Find a baker
            </Link>
            <Link href="/themes" className={footerLink}>
              Designs
            </Link>
            <Link href="/login" className={footerLink}>
              Log in
            </Link>
            <Link href="/report?from=/" className={footerLink}>
              Report a problem
            </Link>
            <span className="text-[var(--ob-on-blue)] [&_a]:hover:text-white">
              <WhatsAppContact variant="footer" />
            </span>
          </nav>
          <LegalLinks lead="Read our" className="text-[15px] text-[var(--ob-on-blue)] [&_a]:text-white" />
        </div>
      </footer>
    </div>
  );
}
