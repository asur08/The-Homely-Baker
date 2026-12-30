import { describe, expect, it } from 'vitest';
import {
  DEMO_ART_FLAVOURS,
  DEMO_ART_KINDS,
  demoArtPath,
  demoArtSvg,
  demoHeroPath,
  demoHeroSvg,
  inferDemoArt,
  parseDemoArtName,
} from '@/lib/demo-art';
import { GET } from '@/app/demo-art/[art]/route';
import { buildBakerDemo } from '@/lib/baker-demos';
import { BAKER_DEMO_PROFILES } from '@/demo_profiles/bakers';

describe('demo drawings', () => {
  it('draws every kind in every flavour as a plain SVG with no scripts or links', () => {
    for (const kind of DEMO_ART_KINDS) {
      for (const flavour of DEMO_ART_FLAVOURS) {
        const svg = demoArtSvg({ kind, flavour });
        expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
        expect(svg.endsWith('</svg>')).toBe(true);
        expect(svg).not.toMatch(/<script|href=|on[a-z]+=|NaN|undefined/i);
      }
    }
  });

  it('round-trips item and hero file names, and refuses anything else', () => {
    const spec = { kind: 'bento', flavour: 'strawberry' } as const;
    expect(parseDemoArtName(demoArtPath(spec).slice('/demo-art/'.length))).toEqual({ type: 'item', spec });
    const hero = [spec, { kind: 'layer', flavour: 'chocolate' } as const];
    expect(parseDemoArtName(demoHeroPath(hero).slice('/demo-art/'.length))).toEqual({ type: 'hero', specs: hero });
    for (const bad of ['bento-strawberry', 'cake-chocolate.svg', 'bento-plaid.svg', '../x.svg', 'hero~.svg', 'hero~a~b~c~d.svg']) {
      expect(parseDemoArtName(bad)).toBeNull();
    }
  });

  it('guesses a sensible drawing from an item name', () => {
    expect(inferDemoArt('Red Velvet Cream Cheese Cake')).toEqual({ kind: 'layer', flavour: 'redvelvet' });
    expect(inferDemoArt('Cupcake Box of 6').kind).toBe('cupcakes');
    expect(inferDemoArt('Country Sourdough')).toEqual({ kind: 'sourdough', flavour: 'wheat' });
    expect(inferDemoArt('Classic Fudge Brownie Slab')).toEqual({ kind: 'brownies', flavour: 'chocolate' });
  });

  it('serves drawings as SVG with a locked-down policy, and 404s for unknown names', async () => {
    const ok = await GET(new Request('http://x/demo-art/layer-chocolate.svg'), {
      params: Promise.resolve({ art: 'layer-chocolate.svg' }),
    });
    expect(ok.status).toBe(200);
    expect(ok.headers.get('content-type')).toContain('image/svg+xml');
    expect(ok.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(await ok.text()).toContain('<svg');
    const hero = await GET(new Request('http://x'), { params: Promise.resolve({ art: 'hero~layer-chocolate~bento-strawberry.svg' }) });
    expect(hero.status).toBe(200);
    const missing = await GET(new Request('http://x'), { params: Promise.resolve({ art: 'nope.svg' }) });
    expect(missing.status).toBe(404);
  });

  it('gives every demo item a photo or a drawing, and every demo shop a top picture', () => {
    for (const raw of BAKER_DEMO_PROFILES) {
      const demo = buildBakerDemo(raw);
      expect(demo.config.heroImage, demo.slug).toMatch(/^\/(demo-art\/hero~|tenants\/)/);
      for (const p of demo.products) {
        expect(p.image, `${demo.slug} ${p.id}`).toBeTruthy();
        if (p.image?.startsWith('/demo-art/')) {
          expect(parseDemoArtName(p.image.slice('/demo-art/'.length))).not.toBeNull();
        }
      }
    }
    // Only Cakeo used the dark theme; demos are light now.
    expect(BAKER_DEMO_PROFILES.map((p) => buildBakerDemo(p).config.themePreset)).not.toContain('velvet');
  });
});
