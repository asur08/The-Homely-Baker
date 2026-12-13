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

/** Kochi home-bakery discovery marketplace (`/explore`). */
export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const params = await searchParams;
  const shops = await getShopRepository().listMarketplaceShops();

  return (
    <>
      <LandingNav />
      <main className="mx-auto max-w-[1120px] space-y-8 px-5 py-8 sm:px-8 sm:py-12">
        <header className="space-y-4">
          <p className="inline-flex items-center rounded-full bg-mint px-3.5 py-1 font-mono text-xs font-semibold text-sign">
            KOCHI HOME BAKERS
          </p>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl space-y-2">
              <h1 className="font-heading text-4xl leading-[1.08] font-bold tracking-[-0.02em] text-sign sm:text-5xl">
                Find a home baker near you in Kochi
              </h1>
              <p className="text-base leading-relaxed text-steel sm:text-lg">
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
