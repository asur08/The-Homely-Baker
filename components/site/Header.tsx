'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChefHat, Menu, ShoppingBag, X } from 'lucide-react';
import type { ShopConfig } from '@/lib/types';

interface HeaderProps {
  shop: ShopConfig;
}

function readTrayCount(slug: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(`tray:${slug}`);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as unknown;
    const lines = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && 'lines' in parsed && Array.isArray((parsed as { lines: unknown[] }).lines)
        ? (parsed as { lines: unknown[] }).lines
        : [];
    return lines.reduce<number>((sum, line) => {
      if (line && typeof line === 'object' && 'qty' in line && typeof (line as { qty: unknown }).qty === 'number') {
        return sum + Math.max(0, (line as { qty: number }).qty);
      }
      return sum + 1;
    }, 0);
  } catch {
    return 0;
  }
}

/**
 * Sticky shop navigation bar with config-driven branding and client-synced tray badge.
 */
export function Header({ shop }: HeaderProps) {
  const pathname = usePathname();
  const [trayCount, setTrayCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const refresh = () => setTrayCount(readTrayCount(shop.slug));
    refresh();
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === `tray:${shop.slug}`) {
        refresh();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [shop.slug]);

  const base = `/s/${shop.slug}`;
  const navLinks = [
    { href: base, label: 'Home' },
    { href: `${base}/menu`, label: 'Menu' },
    { href: `${base}/custom`, label: 'Custom cake' },
    { href: `${base}/kitchen`, label: 'Kitchen' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link href={base} className="group flex flex-col">
          <span className="font-display text-lg font-semibold tracking-tight text-ink transition-colors group-hover:text-accent sm:text-xl">
            {shop.name}
          </span>
          <span className="text-xs text-ink/65">{shop.area}</span>
        </Link>

        <nav aria-label="Storefront navigation" className="hidden items-center gap-6 md:flex">
          {navLinks.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition-colors ${
                  isActive ? 'text-accent underline decoration-2 underline-offset-4' : 'text-ink/80 hover:text-ink'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href={`${base}/kitchen`}
            className="hidden items-center gap-1.5 rounded-full border border-ink/15 bg-butter/60 px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-butter sm:inline-flex md:hidden"
          >
            <ChefHat className="h-3.5 w-3.5 text-accent" />
            <span>Kitchen</span>
          </Link>

          <Link
            href={`${base}/menu`}
            aria-label={`View tray (${trayCount} items)`}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream transition-transform duration-200 hover:-translate-y-0.5"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Tray</span>
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-bold text-cream">
              {trayCount}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 text-ink md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-ink/10 bg-cream px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-primary/50"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
