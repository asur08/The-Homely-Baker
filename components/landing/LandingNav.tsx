'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { BRAND_NAME } from '@/lib/brand';
import { BrandPrimaryMark } from '@/components/brand/BrandLogo';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';

/** Top bar on every platform page: the brand mark, navigation links, support, and primary CTA. */
export function LandingNav() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="mx-auto max-w-[1120px] px-5 py-4 sm:px-8 sm:py-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          aria-label={BRAND_NAME}
          className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline-2"
        >
          <BrandPrimaryMark />
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1 text-[15px] font-semibold whitespace-nowrap sm:gap-2">
          <Link href="/explore" className="hidden min-h-11 items-center rounded-full px-3 hover:bg-mint md:inline-flex">
            Find a baker
          </Link>
          <Link href="/themes" className="hidden min-h-11 items-center rounded-full px-3 hover:bg-mint md:inline-flex">
            Designs
          </Link>
          <Link href="/#pricing" className="hidden min-h-11 items-center rounded-full px-3 hover:bg-mint md:inline-flex">
            Pricing
          </Link>
          <span className="hidden md:inline-flex">
            <WhatsAppContact variant="nav" />
          </span>
          <Link href="/login" className="hidden min-h-11 items-center rounded-full px-3 hover:bg-mint sm:inline-flex">
            Log in
          </Link>
          <Link href="/signup" className="btn-main px-4 text-sm sm:text-base">
            Start free
          </Link>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-platform-nav"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-sign/20 bg-white/70 text-sign hover:bg-mint md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </nav>
      </div>

      {menuOpen && (
        <nav
          id="mobile-platform-nav"
          aria-label="Mobile navigation"
          className="mt-3 flex flex-col gap-1 rounded-2xl border border-sign/15 bg-white p-3 text-[15px] font-semibold md:hidden"
        >
          <Link
            href="/explore"
            onClick={() => setMenuOpen(false)}
            className="inline-flex min-h-11 items-center rounded-xl px-3 hover:bg-mint"
          >
            Find a baker
          </Link>
          <Link
            href="/themes"
            onClick={() => setMenuOpen(false)}
            className="inline-flex min-h-11 items-center rounded-xl px-3 hover:bg-mint"
          >
            Designs
          </Link>
          <Link
            href="/#pricing"
            onClick={() => setMenuOpen(false)}
            className="inline-flex min-h-11 items-center rounded-xl px-3 hover:bg-mint"
          >
            Pricing
          </Link>
          <WhatsAppContact variant="nav" />
          <Link
            href="/login"
            onClick={() => setMenuOpen(false)}
            className="inline-flex min-h-11 items-center rounded-xl px-3 hover:bg-mint sm:hidden"
          >
            Log in
          </Link>
        </nav>
      )}
    </header>
  );
}
