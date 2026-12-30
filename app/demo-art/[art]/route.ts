import { demoArtSvg, demoHeroSvg, parseDemoArtName } from '@/lib/demo-art';

/**
 * Drawn pictures for the sample storefronts (lib/demo-art.ts): /demo-art/<kind>-<flavour>.svg for
 * a menu item, /demo-art/hero~<kind>-<flavour>~....svg for the wide top picture. Anything else is 404.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ art: string }> }) {
  const { art } = await params;
  const parsed = parseDemoArtName(art);
  if (!parsed) return new Response('Not found', { status: 404 });
  const svg = parsed.type === 'hero' ? demoHeroSvg(parsed.specs) : demoArtSvg(parsed.spec);
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=604800, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
