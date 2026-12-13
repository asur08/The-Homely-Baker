import Link from 'next/link';
import { LegalLinks } from '@/components/legal/LegalPage';
import { BrandPrimaryMark, BrandSealMark } from '@/components/brand/BrandLogo';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';

/** The last call to start, then the footer. */
export function FinalCta() {
  return (
    <>
      <section className="px-5 pb-18 sm:px-8 lg:pb-28">
        <div className="sticker mx-auto flex max-w-[1120px] flex-col items-start gap-6 rounded-[32px] bg-cinnamon px-6 py-12 sm:px-12 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="max-w-[36rem] font-heading text-[2.125rem] leading-[1.08] font-bold tracking-[-0.015em] sm:text-5xl">
            Start taking orders in one link today
          </h2>
          <Link href="/signup" className="btn-main shrink-0">
            Start free
          </Link>
        </div>
      </section>
      <footer className="border-t border-sign/15">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-4 px-5 py-8 text-sm text-steel sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <BrandSealMark className="h-12 w-12 shrink-0" />
            <BrandPrimaryMark />
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 font-semibold text-sign">
            <Link href="/explore" className="inline-flex min-h-11 items-center">
              Find a baker
            </Link>
            <Link href="/themes" className="inline-flex min-h-11 items-center">
              Designs
            </Link>
            <Link href="/login" className="inline-flex min-h-11 items-center">
              Log in
            </Link>
            <Link href="/report?from=/" className="inline-flex min-h-11 items-center">
              Report a problem
            </Link>
            <WhatsAppContact variant="footer" />
          </nav>
          <LegalLinks lead="Read our" />
        </div>
      </footer>
    </>
  );
}
