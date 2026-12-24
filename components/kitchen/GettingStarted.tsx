'use client';

import { CheckCircle2, Circle } from 'lucide-react';
import type { Product, ShopConfig } from '@/lib/types';
import type { KitchenTab } from '@/components/kitchen/KitchenTabs';
import { shopLink } from '@/lib/share-kit';

interface GettingStartedProps {
  shop: ShopConfig;
  products: Product[];
  /** Opens a kitchen tab (Share, Menu or Settings). */
  onOpenTab: (tab: KitchenTab) => void;
}

interface Step {
  label: string;
  hint: string;
  done: boolean;
  action: { label: string; tab?: KitchenTab; href?: string };
}

/**
 * A short list on a brand-new kitchen (no orders yet) that walks the baker to their first order.
 * It disappears by itself once the first order arrives.
 */
export function GettingStarted({ shop, products, onOpenTab }: GettingStartedProps) {
  const steps: Step[] = [
    {
      label: 'Share your link',
      hint: 'Put it in your Instagram bio and send it in WhatsApp replies.',
      done: false,
      action: { label: 'Open Share', tab: 'share' },
    },
    {
      label: 'Add photos of your bakes',
      hint: 'Items with a real photo get more orders than the drawn placeholder.',
      done: products.some((p) => Boolean(p.image)),
      action: { label: 'Open Menu', tab: 'menu' },
    },
    {
      label: 'Add your FSSAI number',
      hint: 'Once it is checked, your shop shows the FSSAI badge and can be listed on the Explore page.',
      done: shop.fssai.trim().length > 0,
      action: { label: 'Open Settings', tab: 'settings' },
    },
    {
      label: 'Place a test order yourself',
      hint: 'See exactly what your customers see. This list goes away once your first order comes in.',
      done: false,
      action: { label: 'Open my shop', href: shopLink(shop.slug) },
    },
  ];

  return (
    <section aria-labelledby="getting-started" className="rounded-[28px] bg-white p-5 shadow-[0_10px_24px_-18px_rgba(59,34,24,0.6)] sm:p-6">
      <h2 id="getting-started" className="text-lg font-bold text-ink">
        Get your first order
      </h2>
      <ol className="mt-3 space-y-3">
        {steps.map((step) => (
          <li key={step.label} className="flex flex-wrap items-start gap-3">
            {step.done ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-success" aria-label="Done" />
            ) : (
              <Circle className="mt-0.5 h-5 w-5 flex-none text-ink/40" aria-label="Not done yet" />
            )}
            <div className="min-w-0 flex-1">
              <p className={`font-semibold ${step.done ? 'text-ink/60 line-through' : 'text-ink'}`}>{step.label}</p>
              <p className="text-sm text-ink/70">{step.hint}</p>
            </div>
            {!step.done &&
              (step.action.href ? (
                <a href={step.action.href} target="_blank" rel="noopener noreferrer" className="k-btn-quiet min-h-11 px-4 text-sm">
                  {step.action.label}
                </a>
              ) : (
                <button type="button" onClick={() => onOpenTab(step.action.tab!)} className="k-btn-quiet min-h-11 px-4 text-sm">
                  {step.action.label}
                </button>
              ))}
          </li>
        ))}
      </ol>
    </section>
  );
}
