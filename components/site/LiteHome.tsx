import type { FssaiBadgeInfo } from '@/lib/fssai';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import { welcomePlan } from '@/lib/shop-welcome';
import { MenuClient } from '@/components/menu/MenuClient';
import { SmartHero } from '@/components/site/smart/SmartHero';
import { PhotoStrip } from '@/components/site/smart/PhotoStrip';
import { CelebrationBand } from '@/components/site/smart/CelebrationBand';
import { OrderSteps } from '@/components/site/smart/OrderSteps';

interface LiteHomeProps {
  shop: ShopConfig;
  copy: ShopCopy;
  products: Product[];
  soldOutProductIdsByDay?: Record<string, string[]>;
  fssaiBadge?: FssaiBadgeInfo | null;
}

/**
 * Light home page (Free and Baker plans, so every shop today) that adapts to each shop (lib/shop-welcome.ts): a big welcome, the moving
 * photo strip when the baker has 4+ photos (else the drawn or cover top picture), the menu, a dark
 * celebration band and the order steps in a light band. Colours and type come from the shop's
 * design; how much moves comes from its Calm or Lively choice and the visitor's own setting.
 */
export function LiteHome({ shop, copy, products, soldOutProductIdsByDay, fssaiBadge = null }: LiteHomeProps) {
  const plan = welcomePlan(shop, products);
  return (
    <div className="smart-page" data-motion={plan.motion} data-testid="lite-home">
      <SmartHero shop={shop} copy={copy} plan={plan} fssaiBadge={fssaiBadge} />
      {plan.showPhotoStrip ? (
        <PhotoStrip photos={plan.photos} />
      ) : (
        // Phones: the wide top picture (cover photo or drawn bakes) before the menu, as before.
        shop.heroImage && (
          <div className="mx-auto max-w-6xl px-4 pt-1 sm:px-6 md:hidden" data-testid="shop-hero-phone">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shop.heroImage}
              alt={`Bakes from ${shop.name}`}
              width={1200}
              height={520}
              decoding="async"
              className="aspect-[60/26] w-full rounded-[var(--radius-card)] border border-ink/10 object-cover"
            />
          </div>
        )
      )}
      <section id="menu" className="sm-menu scroll-mt-20" aria-label="Menu">
        <MenuClient shop={shop} products={products} lite hidePageHeading soldOutProductIdsByDay={soldOutProductIdsByDay} />
      </section>
      <CelebrationBand shop={shop} />
      <OrderSteps steps={plan.steps} />
    </div>
  );
}
