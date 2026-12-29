import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildBakerDemo, demoBannerText, dmHookFor, DEMO_UPI_ID, DEMO_WHATSAPP } from '@/lib/baker-demos';
import { buildDemoOrder } from '@/lib/demo-order';
import { storefrontAccess } from '@/lib/go-live';
import { buildMarketplaceSummary } from '@/lib/marketplace';
import { createDemoShopRepository } from '@/lib/repo/demo-shop';
import { slugProblem } from '@/lib/slug';
import { toAdminRawData, type DashboardRows } from '@/lib/admin-dashboard/rows';
import { handleCreateOrder } from '@/lib/server/create-order';
import { handleCreateEnquiry } from '@/lib/server/create-enquiry';
import { handleCreateUpload } from '@/lib/server/uploads';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';

const dir = path.join(process.cwd(), 'demo_profiles', 'bakers');
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
const load = (f: string) => buildBakerDemo(JSON.parse(readFileSync(path.join(dir, f), 'utf8')));

describe('baker demo profiles', () => {
  it('has the five niche shops and the three prospects', () => {
    expect(files.sort()).toEqual(
      ['cakeo', 'crumb-and-co', 'fudge-house', 'piece-o-cake', 'pure-whisk', 'sourdough-and-crumb', 'sweet-little', 'velvet-layers'].map(
        (k) => `${k}.json`,
      ),
    );
  });

  it.each(files)('%s builds a valid demo shop', (file) => {
    const demo = load(file);
    expect(demo.slug).toBe(`demo-${demo.profile.key}`);
    expect(demo.config.demo).toBe(true);
    expect(demo.config.listedInDirectory).toBe(false);
    expect(demo.config.whatsapp).toBe(DEMO_WHATSAPP);
    expect(demo.config.upiId).toBe(DEMO_UPI_ID);
    expect(demo.config.advancePercent).toBe(50);
    expect(demo.products.length).toBeGreaterThanOrEqual(5);
    expect(demo.products.length).toBeLessThanOrEqual(6);
    for (const p of demo.products) {
      expect(Number.isInteger(p.pricePaise)).toBe(true);
      expect(p.pricePaise).toBeGreaterThan(0);
    }
    expect(dmHookFor(demo, 'LINK')).toContain('LINK');
    expect(demo.copy.footerNote).toBe(demoBannerText(demo.config.name));
  });

  it('marks the prospect menus as samples', () => {
    for (const key of ['cakeo', 'piece-o-cake', 'sweet-little']) {
      const demo = load(`${key}.json`);
      expect(demo.profile.prospect?.menuIsSample).toBe(true);
      expect(demo.profile.dmHook).toMatch(/placeholder/);
    }
  });

  it('refuses an item in a category the shop does not have', () => {
    const raw = JSON.parse(readFileSync(path.join(dir, 'cakeo.json'), 'utf8'));
    raw.products[0].category = 'nope';
    expect(() => buildBakerDemo(raw)).toThrow(/category "nope"/);
  });

  it('never appears on Explore', () => {
    const demo = load('crumb-and-co.json');
    expect(buildMarketplaceSummary({ config: demo.config, products: demo.products, takingOrders: true })).toBeNull();
  });

  it('is served in demo mode', async () => {
    const repo = createDemoShopRepository();
    expect((await repo.getShopBySlug('demo-cakeo'))?.name).toBe('Cakeo');
  });

  it('writes the banner in the agreed words', () => {
    expect(demoBannerText('Cakeo')).toBe(
      'Preview Mode — This is a sample storefront built for Cakeo. Claim & customize it free through March 31, 2027 (0% commission).',
    );
  });
});

describe('demo shops are a preview, never a live shop', () => {
  it('opens to anyone as a demo, even without an FSSAI check', () => {
    expect(storefrontAccess({ liveMode: true, verified: false, isStaff: false, demo: true })).toBe('demo');
  });

  it('keeps links starting with demo- away from real bakers', () => {
    expect(slugProblem('demo-cakeo')).toBe('reserved');
    expect(slugProblem('demolition-cakes')).toBeNull();
  });

  const demo = load('crumb-and-co.json');
  const shop = { id: 'shop-1', config: demo.config, products: demo.products };
  const liveAnyway = async () => true;

  it('refuses real orders on the server, even if it looked live', async () => {
    const result = await handleCreateOrder(
      { getShop: async () => shop, isShopLive: liveAnyway } as unknown as Parameters<typeof handleCreateOrder>[0],
      demo.slug,
      sampleCheckout(demo),
    );
    expect(result.body).toMatchObject({ code: 'not_live' });
  });

  it('refuses enquiries and photo uploads on the server', async () => {
    const enquiry = await handleCreateEnquiry(
      { getShop: async () => shop, isShopLive: liveAnyway } as unknown as Parameters<typeof handleCreateEnquiry>[0],
      demo.slug,
      {
        occasion: 'Birthday', neededDate: addDaysToDateString(toIstDateString(new Date()), 10), weightKg: 1, flavour: 'Chocolate',
        eggless: false, notes: '', photoUrls: [], method: 'pickup', customerName: 'Asha', whatsapp: '9847012345',
      },
    );
    expect(enquiry.body).toMatchObject({ code: 'not_live' });
    const upload = await handleCreateUpload(
      {
        getShop: async () => shop,
        createSignedUpload: async () => ({ uploadUrl: 'x' }),
        supabaseUrl: 'https://x.supabase.co',
        isStaff: async () => false,
      },
      demo.slug,
      { kind: 'reference', contentType: 'image/jpeg', size: 1000 },
    );
    expect(upload.status).toBe(409);
  });

  it('prices a sample order in the browser with the 50% advance, and sends nothing', () => {
    const order = buildDemoOrder(demo.config, demo.products, sampleCheckout(demo));
    expect(order.totalPaise).toBe(85000);
    expect(order.depositPaise).toBe(42500);
    expect(order.code.startsWith(demo.config.orderPrefix)).toBe(true);
  });

  it('leaves demo shops out of the admin dashboard', () => {
    const rows: DashboardRows = {
      shops: [
        { id: 'a', slug: 'real', plan: 'free', active: true, created_at: '2026-12-01', name: 'Real', listed: null, demo: null },
        { id: 'b', slug: 'demo-cakeo', plan: 'free', active: true, created_at: '2026-12-29', name: 'Cakeo', listed: 'false', demo: 'true' },
      ],
      settings: [], staff: [], products: [], fssai: [], orders: [], enquiries: [], paymentReports: [], users: [], ordersCapped: false,
    };
    expect(toAdminRawData(rows, () => false).shops.map((s) => s.slug)).toEqual(['real']);
  });
});

function sampleCheckout(demo: ReturnType<typeof load>) {
  const truffle = demo.products.find((p) => p.id === 'belgian-truffle')!;
  const today = toIstDateString(new Date());
  let date = addDaysToDateString(today, 4);
  // Not on the shop's closed day.
  while (demo.config.closedDays.includes(new Date(`${date}T12:00:00+05:30`).getDay())) date = addDaysToDateString(date, 1);
  return {
    customerName: 'Asha',
    whatsapp: '9847012345',
    method: 'pickup' as const,
    fulfilDate: date,
    slotId: demo.config.slots[0].id,
    policyAccepted: true,
    lines: [
      {
        type: 'options' as const,
        productId: truffle.id,
        choices: { size: '500g' },
        qty: 1,
        pricePaise: truffle.pricePaise,
      },
    ],
  };
}
