'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { BRAND_NAME } from '@/lib/brand';
import { SHOW_PLAN_PRICES } from '@/lib/platform-plans';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';

const LINKS = [
  { href: '#how', label: 'How it works' },
  { href: '#designs', label: 'Designs' },
  { href: '/explore', label: 'Find a baker' },
  // The Pricing link comes back with the pricing section (SHOW_PLAN_PRICES).
  ...(SHOW_PLAN_PRICES ? [{ href: '/#pricing', label: 'Pricing' }] : []),
];

const link = 'min-h-11 items-center px-2 font-semibold text-[var(--ob-on-blue)] transition-colors hover:text-white';

/** The order book's top bar, on the blue cover: the wordmark, the real links and "Start free". */
export function BookNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="ob-band-blue relative z-20">
      <div className="ob-wrap flex items-center justify-between gap-2 py-4">
        <Link href="/" className="inline-flex min-h-11 min-w-0 items-center gap-2 text-white">
          <Mark className="h-7 w-7 shrink-0 sm:h-8 sm:w-8" />
          <span className="font-[family-name:var(--ob-display)] text-[1.02rem] font-extrabold tracking-[-0.02em] whitespace-nowrap sm:text-[1.35rem]">
            {BRAND_NAME}
          </span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-[15px] whitespace-nowrap lg:gap-3">
          {LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className={`${link} hidden underline-offset-4 hover:underline lg:inline-flex`}>
              {label}
            </Link>
          ))}
          <span className="hidden text-[var(--ob-on-blue)] lg:inline-flex [&_a]:hover:bg-transparent [&_a]:hover:text-white">
            <WhatsAppContact variant="nav" />
          </span>
          <Link href="/login" className={`${link} hidden underline-offset-4 hover:underline sm:inline-flex`}>
            Log in
          </Link>
          <Link href="/signup" className="ob-btn ob-btn-yellow ml-1 min-h-11 px-3.5 sm:px-4">
            Start free
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="book-mobile-nav"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[10px] text-white ring-2 ring-[var(--ob-on-blue)]/60 lg:hidden"
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </nav>
      </div>
      {open && (
        <nav id="book-mobile-nav" aria-label="Mobile navigation" className="ob-wrap border-t border-white/15 pb-5 lg:hidden">
          <ul className="flex flex-col py-2 text-[1.05rem]">
            {[...LINKS, { href: '/login', label: 'Log in' }].map(({ href, label }) => (
              <li key={href}>
                <Link href={href} onClick={() => setOpen(false)} className="flex min-h-12 items-center border-b border-white/10 font-semibold text-white">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

/** The mark: a small order book, its pages fanned white, pink and yellow. */
export function Mark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="9" y="9" width="19" height="19" rx="2.5" fill="#F2E27D" />
      <rect x="6.5" y="6.5" width="19" height="19" rx="2.5" fill="#F6D4D2" />
      <rect x="4" y="4" width="19" height="19" rx="2.5" fill="#fff" />
      <path d="M8 10h11M8 14h11M8 18h7" stroke="#1F3C88" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
