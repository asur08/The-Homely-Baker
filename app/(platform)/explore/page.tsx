import type { Metadata } from 'next';
import Link from 'next/link';
import { getShopRepository } from '@/lib/repo';
import { buildExploreMetadata } from '@/lib/marketplace';
import { WarmPage } from '@/components/landing/WarmPage';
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
    <WarmPage
      note="baked nearby, ordered direct"
      title="Find a home baker near you"
      intro={
        <p>
          Browse FSSAI-registered local kitchens by neighbourhood, occasion and today&apos;s baking slots, and order
          straight from the baker with no middleman markup.
        </p>
      }
      aside={
        <Link href="/signup" className="btn-quiet">
          Bake from home? List your kitchen
        </Link>
      }
      cta
    >
      <ExploreClient
        shops={shops}
        initialLocality={params.area || 'all'}
        initialOccasion={params.occasion || 'all'}
        initialEggless={params.eggless === '1' || params.eggless === 'true'}
      />
    </WarmPage>
  );
}
