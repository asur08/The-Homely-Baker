import type { ReactNode } from 'react';
import type { ShopConfig, ShopCopy } from '@/lib/types';
import type { FssaiBadgeInfo } from '@/lib/fssai';
import { Header } from '@/components/site/Header';
import { PausedBanner } from '@/components/site/PausedBanner';
import { Footer } from '@/components/site/Footer';

interface LiteShellProps {
  shop: ShopConfig;
  copy: ShopCopy;
  children: ReactNode;
  fssaiBadge?: FssaiBadgeInfo | null;
  /** Shown under the header, e.g. the baker's private-preview note before the shop goes live. */
  notice?: ReactNode;
}

/** The light page frame for Free and Baker plans: no preloader, smooth scroll or page transitions. */
export function LiteShell({ shop, copy, children, fssaiBadge = null, notice = null }: LiteShellProps) {
  return (
    <div data-testid="lite-shell" className="flex min-h-screen flex-col">
      <Header shop={shop} />
      <div className="pt-20">
        {notice}
        <PausedBanner slug={shop.slug} message={copy.pausedBanner} whatsapp={shop.whatsapp} shopName={shop.name} />
      </div>
      <main className="flex-1">{children}</main>
      <Footer shop={shop} copy={copy} fssaiBadge={fssaiBadge} />
    </div>
  );
}
