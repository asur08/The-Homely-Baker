// @vitest-environment jsdom
// End of Stage C check (roadmap): a reference photo uploads and shows on the kitchen card,
// and sixty fast fake orders from one address get blocked.
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { EnquiryCard } from '@/components/kitchen/EnquiryCard';
import { photoPublicBase } from '@/lib/photos';
import { handleCreateEnquiry, type EnquiryDeps } from '@/lib/server/create-enquiry';
import { RATE_RULES, type HitRateLimit } from '@/lib/server/rate-limit';
import { handleCreateUpload } from '@/lib/server/uploads';
import type { Enquiry } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

const SB = 'https://proj.supabase.co';
const SHOP = '7e57ab1e-0000-4000-8000-000000000001';

afterEach(() => {
  cleanup();
  vi.doUnmock('@/lib/server/supabase-admin');
  vi.resetModules();
});

describe('Stage C smoke', () => {
  it('a reference photo uploads, is accepted with the enquiry and shows on the kitchen card', async () => {
    const getShop = async () => ({ id: SHOP, config, products });
    const ticket = await handleCreateUpload(
      { getShop, supabaseUrl: SB, isStaff: async () => false, createSignedUpload: async () => ({ uploadUrl: `${SB}/up` }) },
      'eroor-demo',
      { kind: 'reference', contentType: 'image/jpeg', size: 250_000 },
    );
    const { publicUrl } = (ticket.body as { upload: { publicUrl: string } }).upload;
    expect(publicUrl.startsWith(`${photoPublicBase(SB)}shops/${SHOP}/reference/`)).toBe(true);

    let saved: Enquiry | undefined;
    const deps: EnquiryDeps = {
      getShop,
      isShopLive: async () => true,
      getSettings: async () => ({ shopSlug: 'eroor-demo', takingOrders: true }),
      insertEnquiry: async (_shopId, enquiry) => {
        saved = enquiry;
      },
      supabaseUrl: SB,
      now: () => new Date('2026-12-10T04:30:00Z'),
    };
    const res = await handleCreateEnquiry(deps, 'eroor-demo', {
      occasion: 'Birthday',
      neededDate: '2026-12-20',
      weightKg: 1,
      flavour: 'Chocolate',
      eggless: false,
      notes: 'Like this photo',
      photoUrls: [publicUrl],
      method: 'pickup',
      customerName: 'Asha',
      whatsapp: '9000000002',
    });
    expect(res.status).toBe(201);

    render(
      <EnquiryCard shop={config} enquiry={saved!} onSaveQuote={async () => saved!} onConvert={async () => null} />,
    );
    const img = screen.getByAltText('Enquiry reference 1');
    expect(img.getAttribute('src')).toBe(publicUrl);
  });

  it('sixty fast orders from one address: ten reach the shop, fifty get 429', async () => {
    const hits = new Map<string, number>();
    const hitRateLimit: HitRateLimit = async (key, limit) => {
      hits.set(key, (hits.get(key) ?? 0) + 1);
      return (hits.get(key) ?? 0) <= limit;
    };
    vi.doMock('@/lib/server/supabase-admin', () => ({ createAdminDeps: () => ({ hitRateLimit }) }));
    const { runJsonRoute } = await import('@/lib/server/json-route');
    const handler = vi.fn(async () => ({ status: 201, body: { order: {} } }));
    const counts: Record<number, number> = {};
    for (let i = 0; i < 60; i++) {
      const req = new Request('http://localhost/api/shops/eroor-demo/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9' },
        body: '{}',
      });
      const r = await runJsonRoute(req, 'eroor-demo', handler, RATE_RULES.orders);
      counts[r.status] = (counts[r.status] ?? 0) + 1;
    }
    expect(counts).toEqual({ 201: 10, 429: 50 });
    expect(handler).toHaveBeenCalledTimes(10);
  });
});
