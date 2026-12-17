'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { BRAND_NAME } from '@/lib/brand';
import { SliceWord } from '@/components/landing/CakeSlice';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';
import { SHOW_PLAN_PRICES } from '@/lib/platform-plans';

const LINKS = [
  { href: '/explore', label: 'Find a baker' },
  { href: '/themes', label: 'Designs' },
  // The Pricing link comes back with the pricing section (SHOW_PLAN_PRICES).
  ...(SHOW_PLAN_PRICES ? [{ href: '/#pricing', label: 'Pricing' }] : []),
];

const linkClass =
  'bk-link min-h-11 items-center px-2 font-bold text-bk-cocoa transition-colors hover:text-bk-terra';

/**
 * The landing page's header: the cake-slice wordmark, the real links and a round "Start free" button.
 * It sits wide open at the top and folds into a small floating pill once the page scrolls
 * (`.bk-nav` in globals.css); back at the top it opens up again.
 */
export function WarmNav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [folded, setFolded] = useState(false);
  const topRef = useRef<HTMLSpanElement>(null);

  // A marker at the very top of the page: once it scrolls out of view, the bar folds. No scroll listener needed.
  useEffect(() => {
    const marker = topRef.current;
    if (!marker || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setFolded(!entry.isIntersecting));
    io.observe(marker);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <span ref={topRef} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-20 w-px" />
      <header data-folded={folded || undefined} className="bk-in bk-nav sticky top-0 z-30">
        <div className="bk-nav-bar mx-auto flex items-center justify-between gap-2 px-4 sm:gap-4 py-3 sm:px-6">
          <Link
            href="/"
            aria-label={BRAND_NAME}
            className="bk-soft inline-flex min-h-11 items-center rounded-full font-bake text-[1.3rem] leading-none min-[400px]:text-[1.45rem] font-bold whitespace-nowrap text-bk-ink sm:text-[1.75rem]"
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
    </>
  );
}
