import { getShopRepository } from '@/lib/repo';

/** Lets a baker "Add to Home screen": the kitchen opens like an app. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await getShopRepository().getShopBySlug(slug);
  const name = shop ? `${shop.name} kitchen` : 'Kitchen';
  return Response.json(
    {
      name,
      short_name: 'Kitchen',
      start_url: `/s/${slug}/kitchen`,
      scope: `/s/${slug}/`,
      display: 'standalone',
      background_color: '#fff8ee',
      theme_color: '#2b1d14',
      icons: [
        { src: '/icons/kitchen-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/kitchen-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
}
