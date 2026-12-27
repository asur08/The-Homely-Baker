'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { LogoutButton } from '@/components/auth/LogoutButton';
import type { ShopConfig } from '@/lib/types';
import { BrandBundtIcon } from '@/components/brand/BrandLogo';
import { Scallops } from '@/components/kitchen/KitchenDecor';

interface KitchenHeaderProps {
  shop: ShopConfig;
  takingOrders: boolean;
  onToggleTakingOrders: () => void;
}

/**
 * The "Taking orders" switch: a knob that slides, with the words beside it. The phone header's copy
 * is the page's one `switch`; the desktop sidebar's copy is a plain toggle button so the two never
 * clash for screen readers (only one shows at a time).
 */
export function TakingOrdersSwitch({
  takingOrders,
  onToggle,
  className = '',
  asSwitch = true,
  compact = false,
}: {
  takingOrders: boolean;
  onToggle: () => void;
  className?: string;
  asSwitch?: boolean;
  /** Phones: "Open" instead of "Taking orders", so the switch fits beside the shop name. */
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      {...(asSwitch
        ? { role: 'switch', 'aria-checked': takingOrders, 'aria-label': 'Taking orders' }
        : { 'aria-pressed': takingOrders })}
      onClick={onToggle}
      className={`inline-flex min-h-11 items-center gap-2.5 rounded-full bg-white/10 py-1.5 pr-3.5 pl-2 text-[0.95rem] font-extrabold text-[#FFF3D6] transition-colors hover:bg-white/15 ${className}`}
    >
      <span className="k-switch" aria-hidden="true" />
      {takingOrders ? (
        <span>
          <span className={compact ? 'hidden sm:inline' : ''}>Taking orders</span>
          {compact && <span className="sm:hidden">Open</span>}
        </span>
      ) : (
        <span>Paused</span>
      )}
    </button>
  );
}

/**
 * Phone header: a chocolate band with a scalloped frosting edge, the shop's name, its links and the
 * Taking orders switch. It stays at the top while the baker scrolls.
 */
export function KitchenHeader({ shop, takingOrders, onToggleTakingOrders }: KitchenHeaderProps) {
  return (
    <header className="sticky top-0 z-30">
      <div className="bg-ink text-[#FFF3D6]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 pt-3 pb-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandBundtIcon className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg leading-tight text-[#FFF3D6]">{shop.name}</h1>
              <div className="flex flex-wrap items-center gap-x-3">
                <Link
                  href={`/s/${shop.slug}`}
                  className="hit-area inline-flex items-center gap-1 text-sm font-semibold text-[#FFF3D6]/80 hover:text-[#FFF3D6]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to site
                </Link>
                <Link
                  href={`/report?from=/s/${shop.slug}/kitchen`}
                  className="hit-area inline-flex items-center text-sm font-semibold text-[#FFF3D6]/80 underline underline-offset-2 hover:text-[#FFF3D6]"
                >
                  Report a problem
                </Link>
                {process.env.NEXT_PUBLIC_DATA_MODE === 'live' && (
                  <LogoutButton className="hit-area text-sm font-semibold text-[#FFF3D6]/80 underline underline-offset-2 hover:text-[#FFF3D6]" />
                )}
              </div>
            </div>
          </div>
          <TakingOrdersSwitch compact takingOrders={takingOrders} onToggle={onToggleTakingOrders} className="flex-none" />
        </div>
      </div>
      <Scallops />
    </header>
  );
}
