import { describe, expect, it, vi } from 'vitest';
import { buildMarketplaceSummary } from '@/lib/marketplace';
import { handleCreateOrder, type OrderDeps } from '@/lib/server/create-order';
import { handleCreateEnquiry, type EnquiryDeps } from '@/lib/server/create-enquiry';
import { HUMAN_CHECK_HEADER, passesHumanCheck } from '@/lib/server/human-check';
import { handleBlockNumber, handleSafetyStatus, type ShopSafetyDeps } from '@/lib/server/shop-safety';
import { runPhotoCleanup } from '@/lib/server/photo-cleanup';
import { handleSignup, SignupConflict, type SignupDeps } from '@/lib/server/signup';
import { changeNoticeText } from '@/lib/shop-safety';
import { contentSecurityPolicy } from '@/lib/security-headers';
import { slugProblem } from '@/lib/slug';
import { takeHumanCheckHeaders, setHumanCheckToken } from '@/lib/human-check-token';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { validSignup } from './fixtures/signup-input';

// Fixes from the 19 Dec 2026 security check (docs: "The Homely Baker: hacker's-eye security check").
const NOW = new Date('2026-12-15T04:30:00Z'); // 10:00 IST

describe('fix 1: the FSSAI tick needs an approved number', () => {
  it('live summaries take the tick from the database answer, not the typed number', () => {
    const typedOnly = buildMarketplaceSummary({ config, products, takingOrders: true, fssaiVerified: false });
    expect(typedOnly?.fssaiVerified).toBe(false);
    const approved = buildMarketplaceSummary({ config, products, takingOrders: true, fssaiVerified: true });
    expect(approved?.fssaiVerified).toBe(true);
  });

  it('sign-up answers 409 when another shop already uses the name', async () => {
    const deps: SignupDeps = {
      isSlugTaken: async () => false,
      createShop: async () => {
        throw new SignupConflict('name_taken');
      },
    };
    const res = await handleSignup(deps, 'user-1', validSignup);
    expect(res).toMatchObject({ status: 409, body: { code: 'name_taken' } });
  });

  it('names that could pass as the platform are reserved', () => {
    for (const name of ['thehomelybaker', 'official', 'verify', 'pay', 'checkout']) expect(slugProblem(name)).toBe('reserved');
    expect(slugProblem('ammas-cakes')).toBeNull();
  });
});

describe('fix 4: blocked numbers and the human check', () => {
  const orderDeps = (blocked: string[]): OrderDeps => ({
    getShop: async () => ({ id: 'shop-1', config, products }),
    isShopLive: async () => true,
    getSettings: async () => ({ shopSlug: 'eroor-demo', takingOrders: true }),
    listOrdersForDate: async () => [],
    listSoldOut: async () => [],
    placeOrder: vi.fn(async () => undefined),
    supabaseUrl: 'https://test.supabase.co',
    now: () => NOW,
    isBlockedPhone: async (_shopId, phone) => blocked.includes(phone),
  });
  const order = {
    customerName: 'Asha',
    whatsapp: '+91 90000 00002',
    method: 'pickup',
    fulfilDate: '2026-12-16',
    slotId: 'afternoon',
    lines: [{ type: 'simple', productId: 'wheat-cinnamon-rolls-4', qty: 2, pricePaise: 76000 }],
  };

  it('refuses an order from a number the shop blocked, after normalising it', async () => {
    const deps = orderDeps(['9000000002']);
    const res = await handleCreateOrder(deps, 'eroor-demo', order);
    expect(res).toMatchObject({ status: 403, body: { code: 'blocked' } });
    expect(deps.placeOrder).not.toHaveBeenCalled();
    expect((await handleCreateOrder(orderDeps([]), 'eroor-demo', order)).status).toBe(201);
  });

  it('refuses an enquiry from a blocked number', async () => {
    const deps: EnquiryDeps = {
      getShop: async () => ({ id: 'shop-1', config, products }),
      isShopLive: async () => true,
      getSettings: async () => ({ shopSlug: 'eroor-demo', takingOrders: true }),
      insertEnquiry: vi.fn(async () => undefined),
      supabaseUrl: 'https://test.supabase.co',
      now: () => NOW,
      isBlockedPhone: async () => true,
    };
    const res = await handleCreateEnquiry(deps, 'eroor-demo', {
      occasion: 'Birthday',
      neededDate: '2026-12-30',
      weightKg: 1,
      flavour: 'Chocolate',
      eggless: false,
      notes: '',
      photoUrls: [],
      method: 'pickup',
      customerName: 'Asha',
      whatsapp: '9000000002',
    });
    expect(res.status).toBe(403);
    expect(deps.insertEnquiry).not.toHaveBeenCalled();
  });

  const req = (token?: string) =>
    new Request('https://example.test/api', { method: 'POST', headers: token ? { [HUMAN_CHECK_HEADER]: token } : {} });

  it('lets everything through while Turnstile is switched off', async () => {
    expect(await passesHumanCheck(req(), '1.2.3.4', { secret: '' })).toBe(true);
  });

  it('asks Cloudflare about the token when switched on', async () => {
    const fetchFn = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const form = new URLSearchParams(String(init?.body));
      return new Response(JSON.stringify({ success: form.get('response') === 'good' }));
    });
    expect(await passesHumanCheck(req('good'), '1.2.3.4', { secret: 's', fetchFn: fetchFn as typeof fetch })).toBe(true);
    expect(await passesHumanCheck(req('bad'), '1.2.3.4', { secret: 's', fetchFn: fetchFn as typeof fetch })).toBe(false);
    expect(await passesHumanCheck(req(), '1.2.3.4', { secret: 's', fetchFn: fetchFn as typeof fetch })).toBe(false);
  });

  it('lets a request through when Cloudflare cannot be reached', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetchFn = vi.fn(async () => {
      throw new Error('offline');
    });
    expect(await passesHumanCheck(req('any'), '1.2.3.4', { secret: 's', fetchFn: fetchFn as typeof fetch })).toBe(true);
    error.mockRestore();
  });

  it('the browser sends a token once and then needs a fresh one', () => {
    setHumanCheckToken('tok');
    expect(takeHumanCheckHeaders()).toEqual({ [HUMAN_CHECK_HEADER]: 'tok' });
    expect(takeHumanCheckHeaders()).toEqual({});
  });
});

describe('fix 5: the kitchen hears about payment detail changes', () => {
  const deps = (staff: boolean): ShopSafetyDeps & { setBlocked: ReturnType<typeof vi.fn> } => ({
    getShopId: async () => 'shop-1',
    isStaff: async () => staff,
    listBlocked: async () => ['9847012345'],
    listChanges: async () => [{ id: 3, field: 'upiId', changedAt: '2026-12-19T11:00:00Z' }],
    setBlocked: vi.fn(async () => undefined),
    now: () => NOW,
  });

  it('only the shop sees its blocked numbers and changes', async () => {
    expect((await handleSafetyStatus(deps(false), 'eroor-demo')).status).toBe(403);
    expect(await handleSafetyStatus(deps(true), 'eroor-demo')).toEqual({
      status: 200,
      body: {
        safety: {
          blockedPhones: ['9847012345'],
          recentChanges: [{ id: 3, field: 'upiId', changedAt: '2026-12-19T11:00:00Z' }],
        },
      },
    });
  });

  it('blocks a normalised Indian number, and only for the shop', async () => {
    const staff = deps(true);
    expect(await handleBlockNumber(staff, 'eroor-demo', { phone: '+91 98470 12345', blocked: true })).toMatchObject({
      status: 200,
    });
    expect(staff.setBlocked).toHaveBeenCalledWith('shop-1', '9847012345', true);
    expect((await handleBlockNumber(staff, 'eroor-demo', { phone: '123', blocked: true })).status).toBe(400);
    expect((await handleBlockNumber(deps(false), 'eroor-demo', { phone: '9847012345', blocked: true })).status).toBe(403);
  });

  it('says plainly what changed and when (India time)', () => {
    expect(
      changeNoticeText([
        { id: 3, field: 'upiId', changedAt: '2026-12-19T11:00:00Z' },
        { id: 2, field: 'whatsapp', changedAt: '2026-12-18T11:00:00Z' },
      ]),
    ).toMatch(/^Your UPI ID was changed on 19 Dec.*4:30.*Your WhatsApp number also changed this week\.$/);
    expect(changeNoticeText([])).toBeNull();
  });
});

describe('fix 7: unused customer photos are cleaned up', () => {
  it('removes only reference photos, in batches', async () => {
    const pages = [
      ['shops/a/reference/1.jpg', 'shops/a/product/2.jpg', 'elsewhere/3.jpg'],
      [],
    ];
    const remove = vi.fn(async () => undefined);
    const result = await runPhotoCleanup({ listStale: async () => pages.shift() ?? [], remove });
    expect(remove).toHaveBeenCalledWith(['shops/a/reference/1.jpg']);
    expect(result).toEqual({ removed: 1 });
  });
});

describe('fix 9: only our own scripts run', () => {
  it('limits scripts to our site and the human check', () => {
    const csp = contentSecurityPolicy(false);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com");
    expect(csp).not.toContain('unsafe-eval');
    expect(contentSecurityPolicy(true)).toContain("'unsafe-eval'");
  });
});
