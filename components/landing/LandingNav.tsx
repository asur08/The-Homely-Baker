'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { BRAND_NAME } from '@/lib/brand';
import { BrandPrimaryMark } from '@/components/brand/BrandLogo';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';

/** Editorial hairline navigation bar across all platform pages. */
export function LandingNav() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-sign/12 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <Link
          href="/"
          aria-label={BRAND_NAME}
          className="inline-flex min-h-11 items-center rounded focus-visible:outline-2"
        >
          <BrandPrimaryMark />
        </Link>

        <nav
          aria-label="Main"
          className="flex items-center gap-1.5 text-[13px] font-medium tracking-[0.02em] whitespace-nowrap sm:gap-2"
        >
          <Link
            href="/explore"
            className="editorial-link hidden min-h-11 items-center px-3 text-sign/80 transition-colors hover:text-sign md:inline-flex"
          >
            Find a baker
          </Link>
          <Link
            href="/themes"
            className="editorial-link hidden min-h-11 items-center px-3 text-sign/80 transition-colors hover:text-sign md:inline-flex"
          >
            Designs
          </Link>
          <Link
            href="/#pricing"
            className="editorial-link hidden min-h-11 items-center px-3 text-sign/80 transition-colors hover:text-sign md:inline-flex"
          >
            Pricing
          </Link>
          <span className="hidden md:inline-flex">
            <WhatsAppContact variant="nav" />
          </span>
          <span aria-hidden="true" className="mx-1 hidden h-4 w-px bg-sign/15 sm:inline-block" />
          <Link
            href="/login"
            className="editorial-link hidden min-h-11 items-center px-3 text-sign/80 transition-colors hover:text-sign sm:inline-flex"
          >
            Log in
          </Link>
          <Link href="/signup" className="btn-main min-h-10 px-4 text-xs sm:min-h-11 sm:px-5 sm:text-[13px]">
            <span>Start free</span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
          </Link>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-platform-nav"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-sign/20 bg-ivory text-sign transition-colors hover:border-sign md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </nav>
      </div>

      {menuOpen && (
        <nav
          id="mobile-platform-nav"
          aria-label="Mobile navigation"
          className="motion-rise border-t border-sign/12 bg-ivory px-5 py-3 text-sm font-medium md:hidden"
        >
          <div className="flex flex-col gap-1">
            <Link
              href="/explore"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-11 items-center rounded px-3 hover:bg-cinnamon"
            >
              Find a baker
            </Link>
            <Link
              href="/themes"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-11 items-center rounded px-3 hover:bg-cinnamon"
            >
              Designs
            </Link>
            <Link
              href="/#pricing"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-11 items-center rounded px-3 hover:bg-cinnamon"
            >
              Pricing
            </Link>
            <WhatsAppContact variant="nav" />
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-11 items-center rounded px-3 hover:bg-cinnamon sm:hidden"
            >
              Log in
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
