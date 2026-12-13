import type { Metadata } from 'next';
import Link from 'next/link';
import { getShopRepository } from '@/lib/repo';
import { buildExploreMetadata } from '@/lib/marketplace';
import { LandingNav } from '@/components/landing/LandingNav';
import { FinalCta } from '@/components/landing/FinalCta';
import { ExploreClient } from '@/components/explore/ExploreClient';

interface ExplorePageProps {
  searchParams: Promise<{ area?: string; occasion?: string; eggless?: string }>;
}

export async function generateMetadata({ searchParams }: ExplorePageProps): Promise<Metadata> {
  const params = await searchParams;
  return buildExploreMetadata(params);
}

/** Kochi home-bakery discovery directory (`/explore`). */
export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const params = await searchParams;
  const shops = await getShopRepository().listMarketplaceShops();

  return (
    <>
      <LandingNav />
      <main className="mx-auto max-w-[1160px] space-y-10 px-5 py-10 sm:px-8 sm:py-14">
        <header className="space-y-4 border-b border-sign/12 pb-8">
          <p className="inline-flex items-center gap-2 border border-sign/15 bg-ivory px-3 py-1 font-mono text-[11px] font-medium tracking-[0.14em] text-steel uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-sienna" aria-hidden="true" />
            <span>Kochi Home Bakers</span>
          </p>
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl space-y-3">
              <h1 className="font-heading text-4xl leading-[1.02] font-semibold tracking-[-0.025em] text-sign sm:text-5xl">
                Find a home baker <em className="font-normal italic text-sienna">near you</em> in Kochi
              </h1>
              <p className="text-[16px] leading-[1.6] text-steel sm:text-[17px]">
                Browse FSSAI-registered local kitchens by neighbourhood, occasion, and today&apos;s baking slots — and
                order directly with zero middleman markups.
              </p>
            </div>
            <Link href="/signup" className="btn-quiet shrink-0">
              Bake in Kochi? List your kitchen
            </Link>
          </div>
        </header>

        <ExploreClient
          shops={shops}
          initialLocality={params.area || 'all'}
          initialOccasion={params.occasion || 'all'}
          initialEggless={params.eggless === '1' || params.eggless === 'true'}
        />
      </main>
      <FinalCta />
    </>
  );
}
