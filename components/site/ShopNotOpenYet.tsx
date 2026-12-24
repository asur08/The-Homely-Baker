import Link from 'next/link';
import { Store } from 'lucide-react';
import { BRAND_NAME } from '@/lib/brand';

/**
 * What a customer sees on a shop that is not live yet (its FSSAI number is not checked, or has
 * run out): no menu, no prices and no way to order, just a friendly "not yet".
 */
export function ShopNotOpenYet({ shopName }: { shopName: string }) {
  return (
    <section
      data-testid="shop-not-open"
      className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center gap-4 px-6 py-16 text-center"
    >
      <Store className="h-12 w-12 text-accent" aria-hidden="true" />
      <h1 className="font-display text-3xl text-ink sm:text-4xl">{shopName}</h1>
      <p className="text-lg text-ink/80">This shop isn&apos;t taking online orders yet. Please check back soon.</p>
      <Link href="/" className="mt-4 text-sm font-semibold text-ink/70 underline">
        Made with {BRAND_NAME}
      </Link>
    </section>
  );
}
