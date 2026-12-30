import { describe, expect, it } from 'vitest';
import { RETIRED_THEMES, THEME_IDS, designFor, liveThemeId } from '@/lib/themes';
import { PickableThemeSchema, ShopConfigSchema, ThemePresetSchema } from '@/lib/schemas';
import { topPictureArt, withDrawings, withTopPicture } from '@/lib/storefront-look';
import type { Product, ShopConfig } from '@/lib/types';

const item = (over: Partial<Product>): Product =>
  ({
    id: over.id ?? 'x',
    name: 'Plain cake',
    tagline: '',
    category: 'cakes',
    pricePaise: 50000,
    unit: '500 g',
    orderStyle: 'simple',
    occasions: [],
    tags: [],
    veg: true,
    eggless: true,
    leadHours: 24,
    featured: false,
    active: true,
    sort: 1,
    shape: 'round',
    bg: '#EEEEEE',
    ...over,
  }) as Product;

describe('new shop look: drawings for items without photos', () => {
  it('gives an item with no photo a drawing picked from its name, and its card colour', () => {
    const [drawn] = withDrawings([item({ name: 'Red Velvet Jar Cake' })]);
    expect(drawn.image).toMatch(/^\/demo-art\/[a-z]+-redvelvet\.svg$/);
    expect(drawn.bg).not.toBe('#EEEEEE');
  });

  it("never replaces the baker's own photo", () => {
    const own = item({ image: 'https://example.supabase.co/storage/v1/object/public/p/cake.jpg' });
    expect(withDrawings([own])[0]).toBe(own);
  });

  it('does not change the items it is given (nothing is saved)', () => {
    const original = item({ name: 'Pistachio cake' });
    withDrawings([original]);
    expect(original.image).toBeUndefined();
  });
});

describe('new shop look: the top picture', () => {
  const shop = { slug: 's', name: 'Shop' } as ShopConfig;

  it('draws up to three different bakes when the shop has no cover photo', () => {
    const products = ['Red velvet cake', 'Red velvet cupcake', 'Pistachio cake', 'Biscoff cookie', 'Strawberry tart'].map(
      (name, i) => item({ id: `p${i}`, name }),
    );
    const art = topPictureArt(products);
    expect(art.length).toBeLessThanOrEqual(3);
    expect(new Set(art.map((a) => `${a.kind}-${a.flavour}`)).size).toBe(art.length);
    expect(withTopPicture(shop, products).heroImage).toMatch(/^\/demo-art\/hero~/);
  });

  it("keeps the baker's own cover photo", () => {
    const withCover = { ...shop, heroImage: '/own-cover.jpg' };
    expect(withTopPicture(withCover, [item({})]).heroImage).toBe('/own-cover.jpg');
  });

  it('shows no top picture for a shop with no items yet', () => {
    expect(withTopPicture(shop, []).heroImage).toBeUndefined();
  });
});

describe('dark design retired', () => {
  it('leaves Noir Velvet out of every picker and showcase', () => {
    expect(THEME_IDS).not.toContain('velvet');
    expect(THEME_IDS).toHaveLength(11);
  });

  it('shows a shop that still has Noir Velvet saved in the light Maison Ivory design', () => {
    expect(RETIRED_THEMES.velvet).toBe('maison');
    expect(liveThemeId('velvet')).toBe('maison');
    expect(designFor({ themePreset: 'velvet' }).id).toBe('maison');
    expect(designFor({ themePreset: 'rosewater' }).id).toBe('rosewater');
  });

  it('still reads a saved shop with Noir Velvet, but sign-up no longer offers it', () => {
    expect(ThemePresetSchema.safeParse('velvet').success).toBe(true);
    expect(PickableThemeSchema.safeParse('velvet').success).toBe(false);
    expect(PickableThemeSchema.safeParse('maison').success).toBe(true);
    expect(ShopConfigSchema.shape.themePreset).toBe(ThemePresetSchema);
  });
});
