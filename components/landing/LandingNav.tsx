import Link from 'next/link';
import { BRAND_NAME } from '@/lib/brand';

/** Top bar: the name, a few links and the one main action. */
export function LandingNav() {
  return (
    <header className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <Link href="/" className="font-heading text-xl font-extrabold tracking-tight text-sign">
        {BRAND_NAME}
      </Link>
      <nav aria-label="Main" className="flex items-center gap-1 text-[15px] font-semibold sm:gap-2">
        <Link href="/themes" className="hidden rounded-full px-3 py-2 hover:bg-glass md:inline-block">
          Designs
        </Link>
        <a href="#pricing" className="hidden rounded-full px-3 py-2 hover:bg-glass md:inline-block">
          Pricing
        </a>
        <Link href="/login" className="rounded-full px-3 py-2 hover:bg-glass">
          Log in
        </Link>
        <Link href="/signup" className="btn-sticker rounded-full bg-cardamom px-4 py-2 text-white">
          Start free
        </Link>
      </nav>
    </header>
  );
}
