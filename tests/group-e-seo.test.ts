import { describe, expect, it } from 'vitest';
import { jsonLdText, shopJsonLd } from '@/lib/shop-structured-data';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';

describe('E: showing up on Google', () => {
  it('lists the main pages and shops in the sitemap', async () => {
    const { default: sitemap } = await import('@/app/sitemap');
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).toContain('https://www.thehomelybaker.com/explore');
    expect(urls).toContain('https://www.thehomelybaker.com/themes');
    expect(urls.some((u) => u.includes('/s/eroor-demo'))).toBe(true);
  });

  it('describes a shop as a bakery without its street address or phone', () => {
    const data = shopJsonLd(eroorConfig, 'https://amma.example.test');
    expect(data['@type']).toBe('Bakery');
    expect(data.url).toBe('https://amma.example.test');
    const text = jsonLdText(data);
    expect(text).not.toContain(eroorConfig.whatsapp);
    expect(text).not.toContain(eroorConfig.address);
    expect(jsonLdText({ name: '</script><b>' })).not.toContain('</script>');
  });
});
