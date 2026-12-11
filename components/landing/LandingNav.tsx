import Link from 'next/link';
import { BRAND_NAME } from '@/lib/brand';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';

/** Top bar on every platform page: the name, a few links, a person to ask, and the one main action. */
export function LandingNav() {
  return (
    <header className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <Link href="/" className="font-heading text-xl font-extrabold tracking-tight text-sign">
        {BRAND_NAME}
      </Link>
      <nav aria-label="Main" className="flex items-center gap-1 text-[15px] font-semibold whitespace-nowrap sm:gap-2">
        <Link href="/themes" className="hidden rounded-full px-3 py-2 hover:bg-mint md:inline-block">
          Designs
        </Link>
        <Link href="/#pricing" className="hidden rounded-full px-3 py-2 hover:bg-mint sm:inline-block">
          Pricing
        </Link>
        <WhatsAppContact variant="nav" />
        <Link href="/login" className="rounded-full px-2.5 py-2 hover:bg-mint sm:px-3">
          Log in
        </Link>
        <Link href="/signup" className="btn-sticker rounded-full bg-sienna px-4 py-2 text-white">
          Start free
        </Link>
      </nav>
    </header>
  );
}
