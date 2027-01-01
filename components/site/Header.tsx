'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { countBasketItems, useTrayStore } from '@/lib/tray-store';
import type { ShopConfig } from '@/lib/types';
import { TransitionLink } from '@/components/site/PageTransitionLink';
import { useBump } from '@/lib/anim/use-bump';

interface HeaderProps {
  shop: ShopConfig;
}

/**
 * Translucent architectural storefront header (/apple-design material layer) with scroll hide/reveal
 * and live basket count. Respects prefers-reduced-transparency via .glass-bar.
 */
export function Header({ shop }: HeaderProps) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const lines = useTrayStore(shop.slug, (s) => s.lines);
  const openBox = useTrayStore(shop.slug, (s) => s.openBox);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (y > 100 && y > lastY + 8) {
        setHiddenOnScroll(true);
      } else if (y < lastY - 6 || y <= 80) {
        setHiddenOnScroll(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const trayCount = mounted ? countBasketItems(lines, openBox) : 0;
  const trayBump = useBump(trayCount, mounted, true);

  const base = `/s/${shop.slug}`;
  const navLinks = [
    { href: base, label: 'Home' },
    { href: `${base}/menu`, label: 'Menu' },
    ...(shop.occasions.length > 0 ? [{ href: `${base}/custom`, label: 'Custom cake' }] : []),
  ];

  return (
    <header
      data-scrolled={String(scrolled)}
      className={`glass-bar fixed inset-x-0 top-0 z-40 border-b border-ink/12 transition-transform duration-200 ease-[var(--ease-out)] ${
        hiddenOnScroll && !mobileOpen ? '-translate-y-full' : 'translate-y-0'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
        <nav aria-label="Storefront navigation" className="hidden items-center gap-6 md:flex">
          {navLinks.map((item) => {
            const isActive = pathname === item.href;
            return (
              <TransitionLink
                key={item.href}
                href={item.href}
                className={`editorial-link inline-flex min-h-11 items-center text-sm font-medium transition-colors ${
                  isActive ? 'font-semibold text-accent' : 'text-ink/75 hover:text-ink'
                }`}
              >
                {item.label}
              </TransitionLink>
            );
          })}
        </nav>

        <TransitionLink href={base} className="group flex flex-col md:items-center">
          <span className="font-display text-lg font-semibold tracking-tight text-ink transition-colors group-hover:text-accent sm:text-xl">
            {shop.name}
          </span>
          <span className="text-[11px] text-ink/70 md:hidden">{shop.area}</span>
        </TransitionLink>

        <div className="flex items-center gap-2">
          <TransitionLink
            href={`${base}/menu`}
            aria-label={`View basket (${trayCount} ${trayCount === 1 ? 'item' : 'items'})`}
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-button)] bg-ink px-3.5 py-2 text-xs font-semibold text-cream transition-opacity hover:opacity-90 sm:text-sm"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Your basket</span>
            <span
              key={trayBump}
              data-testid="header-tray-count"
              className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold tabular-nums text-ink ${
                trayBump > 0 ? 'motion-pop' : ''
              }`}
            >
              {trayCount}
            </span>
          </TransitionLink>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="hit-area inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-button)] border border-ink/15 bg-cream text-ink md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="motion-rise border-t border-ink/10 bg-cream px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <TransitionLink
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-11 items-center rounded-[var(--radius-tile)] px-3 text-sm font-medium text-ink hover:bg-butter/60"
              >
                {item.label}
              </TransitionLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
