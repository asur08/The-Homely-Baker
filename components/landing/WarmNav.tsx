'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { BRAND_NAME } from '@/lib/brand';
import { SliceWord } from '@/components/landing/CakeSlice';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';

const LINKS = [
  { href: '/explore', label: 'Find a baker' },
  { href: '/themes', label: 'Designs' },
  { href: '/#pricing', label: 'Pricing' },
];

const linkClass =
  'bk-link inline-flex min-h-11 items-center px-2 font-bold text-bk-cocoa transition-colors hover:text-bk-terra';

/** The landing page's header: the cake-slice wordmark, the real links and a round "Start free" button. */
export function WarmNav() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="bk-in sticky top-0 z-30 bg-bk-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-3 sm:px-6">
        <Link
          href="/"
          aria-label={BRAND_NAME}
          className="bk-soft inline-flex min-h-11 items-center rounded-full font-bake text-[1.45rem] leading-none font-bold whitespace-nowrap text-bk-ink sm:text-[1.75rem]"
        >
          <span aria-hidden="true">
            <SliceWord text={BRAND_NAME} after="H" />
          </span>
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1 text-[15px] whitespace-nowrap sm:gap-3">
          {LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className={`${linkClass} hidden md:inline-flex`}>
              {label}
            </Link>
          ))}
          <span className="hidden font-bold text-bk-cocoa md:inline-flex">
            <WhatsAppContact variant="nav" />
          </span>
          <Link href="/login" className={`${linkClass} hidden sm:inline-flex`}>
            Log in
          </Link>
          <Link href="/signup" className="btn-main bk-small">
            Start free
          </Link>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-platform-nav"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border-2 border-bk-ink bg-white text-bk-ink md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </nav>
      </div>

      {menuOpen && (
        <nav
          id="mobile-platform-nav"
          aria-label="Mobile navigation"
          className="mx-5 mb-3 rounded-[28px] border-[2.5px] border-bk-ink bg-white px-4 py-3 font-bold text-bk-ink shadow-[0_5px_0_var(--color-bk-ink)] md:hidden"
        >
          <div className="flex flex-col gap-1">
            {LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-11 items-center rounded-full px-3 hover:bg-bk-blush"
              >
                {label}
              </Link>
            ))}
            <WhatsAppContact variant="nav" />
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-11 items-center rounded-full px-3 hover:bg-bk-blush sm:hidden"
            >
              Log in
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
