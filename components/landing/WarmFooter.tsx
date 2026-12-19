import Link from 'next/link';
import { BRAND_NAME, PARENT_LINE, PARENT_QUOTE } from '@/lib/brand';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { Cupcake, Sprinkles } from '@/components/landing/Decor';
import { ClaimLink } from '@/components/landing/ClaimLink';
import { isLiveMode } from '@/lib/repo';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';

const footerLink = 'bk-link inline-flex min-h-11 items-center text-bk-cocoa transition-colors hover:text-bk-terra';

/**
 * The closing chocolate card with a cupcake, sprinkles and the claim-your-link box, and the footer with the real links. Pages where the
 * baker is already signing up or reading the rules leave the card out (`cta={false}`).
 */
export function WarmFooter({ cta = true }: { cta?: boolean }) {
  return (
    <>
      {cta && (
        <section className="relative z-[1] mx-auto max-w-[1200px] px-5 pt-16 pb-20 sm:px-6">
          <div className="bk-rise relative flex flex-wrap items-center justify-between gap-x-10 gap-y-8 overflow-hidden rounded-[48px] bg-bk-ink px-7 py-12 text-bk-sugar sm:px-10 lg:py-14">
            <Sprinkles />
            <div className="relative flex min-w-0 flex-[1_1_440px] items-center gap-6">
              <Cupcake onDark className="hidden w-[120px] sm:block" />
              <div>
                <p className="font-hand text-[28px] leading-none text-bk-honey">ready in about five minutes</p>
                <h2 className="bk-soft mt-1 font-bake text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.1] font-bold">
                  Start taking orders in one link today
                </h2>
              </div>
            </div>
            <div className="relative flex min-w-0 flex-[1_1_380px]">
              <ClaimLink live={isLiveMode()} />
            </div>
          </div>
        </section>
      )}

      <footer
        className={`relative z-[1] mx-auto flex max-w-[1200px] flex-col gap-4 px-5 ${cta ? 'pt-2.5' : 'pt-6'} pb-12 sm:px-6 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between`}
      >
        <p className="bk-soft font-bake text-[22px] font-bold">
          {BRAND_NAME} <span className="font-hand text-[22px] font-semibold text-bk-terra">fresh from home ovens</span>
        </p>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 text-[15px] font-bold">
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
          <Link href="/contact" className={footerLink}>
            Contact and complaints
          </Link>
          <span className="text-bk-cocoa">
            <WhatsAppContact variant="footer" />
          </span>
        </nav>
        <LegalLinks lead="Read our" className="text-[15px] text-bk-cocoa" />
        <p className="border-t-2 border-dashed border-bk-cocoa/15 pt-4 text-[15px] text-bk-cocoa lg:basis-full">
          <span className="font-bold">{PARENT_LINE}</span>
          <span aria-hidden="true"> · </span>
          <span className="font-hand text-[20px] text-bk-terra">{PARENT_QUOTE}</span>
        </p>
      </footer>
    </>
  );
}
