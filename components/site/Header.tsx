'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ChefHat, Menu, ShoppingBag, X } from 'lucide-react';
import { useTrayStore } from '@/lib/tray-store';
import type { ShopConfig } from '@/lib/types';
import { TransitionLink } from '@/components/site/PageTransition';

interface HeaderProps {
  shop: ShopConfig;
}

/**
 * Floating pill navigation bar that hides on scroll down, returns on scroll up, and shows live tray count.
 */
export function Header({ shop }: HeaderProps) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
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

  const trayCount = mounted
    ? lines.reduce((sum, line) => sum + (line.type === 'box' ? 1 : line.qty), 0) +
      (openBox && openBox.slots.some(Boolean) ? 1 : 0)
    : 0;

  const base = `/s/${shop.slug}`;
  const navLinks = [
    { href: base, label: 'Home' },
    { href: `${base}/menu`, label: 'Menu' },
    ...(shop.occasions.length > 0 ? [{ href: `${base}/custom`, label: 'Custom cake' }] : []),
    { href: `${base}/kitchen`, label: 'Kitchen' },
  ];
  const trayLabel = shop.boxes.length > 0 && shop.occasions.length === 0 ? 'Your box' : 'Your tray';

  return (
    <header
      className={`fixed top-3 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[1200px] -translate-x-1/2 transition-transform duration-300 ${
        hiddenOnScroll && !mobileOpen ? '-translate-y-24' : 'translate-y-0'
      }`}
    >
      <div className="flex h-16 items-center justify-between gap-3 rounded-full border border-ink/10 bg-cream/95 px-4 shadow-[var(--shadow-warm)] backdrop-blur sm:px-6">
        <nav aria-label="Storefront navigation" className="hidden items-center gap-5 md:flex">
          {navLinks.map((item) => {
            const isActive = pathname === item.href;
            return (
              <TransitionLink
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition-colors ${
                  isActive ? 'text-accent underline decoration-2 underline-offset-4' : 'text-ink/80 hover:text-ink'
                }`}
              >
                {item.label}
              </TransitionLink>
            );
          })}
        </nav>

        <TransitionLink href={base} className="group flex flex-col md:items-center">
          <span className="font-display text-base font-bold tracking-tight text-ink transition-colors group-hover:text-accent sm:text-xl">
            {shop.name}
          </span>
          <span className="text-[11px] text-ink/60 md:hidden">{shop.area}</span>
        </TransitionLink>

        <div className="flex items-center gap-2">
          <TransitionLink
            href={`${base}/kitchen`}
            className="hidden items-center gap-1.5 rounded-full border border-ink/15 bg-butter/60 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-butter sm:inline-flex md:hidden"
          >
            <ChefHat className="h-3.5 w-3.5 text-accent" />
            <span>Kitchen</span>
          </TransitionLink>

          <TransitionLink
            href={`${base}/menu`}
            aria-label={`View tray (${trayCount} items)`}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream transition-transform duration-200 hover:-translate-y-0.5 sm:text-sm"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{trayLabel}</span>
            <span
              data-testid="header-tray-count"
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-ink"
            >
              {trayCount}
            </span>
          </TransitionLink>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 bg-cream text-ink md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="mt-2 rounded-[24px] border border-ink/10 bg-cream p-3 shadow-[var(--shadow-warm)] md:hidden"
        >
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <TransitionLink
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-ink hover:bg-butter/60"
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
