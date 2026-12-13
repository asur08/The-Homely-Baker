import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { LegalLinks } from '@/components/legal/LegalPage';
import { BrandPrimaryMark, BrandSealMark } from '@/components/brand/BrandLogo';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';

/** Espresso-framed closing call to action and architectural footer. */
export function FinalCta() {
  return (
    <>
      <section className="px-5 pb-20 sm:px-8 lg:pb-28">
        <div className="mx-auto flex max-w-[1160px] flex-col items-start gap-8 rounded-lg border border-brass/30 bg-espresso px-7 py-12 text-bone sm:px-12 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-[38rem] space-y-2">
            <p className="font-mono text-[11px] tracking-[0.14em] text-brass uppercase">
              Ready in five minutes
            </p>
            <h2 className="font-heading text-[2.25rem] leading-[1.04] font-semibold tracking-[-0.02em] sm:text-5xl">
              Start taking orders in <em className="font-normal italic text-brass">one link</em> today
            </h2>
          </div>
          <Link href="/signup" className="btn-main group shrink-0">
            <span>Start free</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </section>

      <footer className="border-t border-sign/15 bg-paper">
        <div className="mx-auto flex max-w-[1160px] flex-col gap-5 px-5 py-9 text-sm text-steel sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <BrandSealMark className="h-11 w-11 shrink-0" />
            <BrandPrimaryMark />
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 font-medium text-sign">
            <Link href="/explore" className="editorial-link inline-flex min-h-11 items-center">
              Find a baker
            </Link>
            <Link href="/themes" className="editorial-link inline-flex min-h-11 items-center">
              Designs
            </Link>
            <Link href="/login" className="editorial-link inline-flex min-h-11 items-center">
              Log in
            </Link>
            <Link href="/report?from=/" className="editorial-link inline-flex min-h-11 items-center">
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
