// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ReferencePhotos } from '@/components/kitchen/ReferencePhotos';
import { dataUrlToBlob, uploadPhoto } from '@/lib/photo-upload';
import { linePhotoUrls } from '@/lib/tray-format';
import { buildWhatsAppEnquiryUrl } from '@/lib/whatsapp';
import { products } from '@/tenants/eroor-demo/products';
import { config } from '@/tenants/eroor-demo/config';

const LIVE_ENV = {
  NEXT_PUBLIC_DATA_MODE: 'live',
  NEXT_PUBLIC_SUPABASE_URL: 'https://proj.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
};
const saved: Record<string, string | undefined> = {};
const pngFile = () => new File([new Uint8Array([137, 80, 78, 71])], 'cake.png', { type: 'image/png' });

beforeEach(() => {
  for (const key of Object.keys(LIVE_ENV)) saved[key] = process.env[key];
});

afterEach(() => {
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  vi.unstubAllGlobals();
  cleanup();
});

describe('dataUrlToBlob', () => {
  it('keeps the type and bytes', async () => {
    const blob = dataUrlToBlob('data:image/png;base64,iVBORw==');
    expect(blob.type).toBe('image/png');
    expect(blob.size).toBe(4);
  });
});

describe('uploadPhoto', () => {
  it('demo mode keeps the shrunk photo in the browser and calls no server', async () => {
    delete process.env.NEXT_PUBLIC_DATA_MODE;
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    expect(await uploadPhoto('eroor-demo', pngFile(), 'reference')).toMatch(/^data:image\/png;base64,/);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('live mode asks for a one-time link, uploads the photo there and returns its public link', async () => {
    Object.assign(process.env, LIVE_ENV);
    const publicUrl = 'https://proj.supabase.co/storage/v1/object/public/photos/shops/s1/reference/x.png';
    const fetchSpy = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/shops/amma/uploads') {
        expect(JSON.parse(String(init?.body))).toEqual({ kind: 'reference', contentType: 'image/png', size: 4 });
        return new Response(JSON.stringify({ upload: { uploadUrl: 'https://proj.supabase.co/up?token=t', publicUrl } }), {
          status: 201,
        });
      }
      expect(url).toBe('https://proj.supabase.co/up?token=t');
      expect(init?.method).toBe('PUT');
      expect(init?.body).toBeInstanceOf(FormData);
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchSpy);
    expect(await uploadPhoto('amma', pngFile(), 'reference')).toBe(publicUrl);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("live mode shows the server's message when it refuses", async () => {
    Object.assign(process.env, LIVE_ENV);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ code: 'rate_limited', message: 'Too many tries.' }), { status: 429 })),
    );
    await expect(uploadPhoto('amma', pngFile(), 'reference')).rejects.toThrow('Too many tries.');
  });

  it('refuses types our storage does not take', async () => {
    const gif = new File([new Uint8Array([71, 73, 70])], 'a.gif', { type: 'image/gif' });
    await expect(uploadPhoto('amma', gif, 'reference')).rejects.toThrow(/JPG, PNG or WebP/);
  });
});

describe('reference photos in the kitchen', () => {
  const product = products.find((p) => p.options?.some((g) => g.type === 'photo'))!;
  const group = product.options!.find((g) => g.type === 'photo')!;
  const link = 'https://proj.supabase.co/storage/v1/object/public/photos/shops/s1/reference/a.jpg';

  it('finds the photo on an order line', () => {
    const line = { type: 'options' as const, productId: product.id, choices: { [group.id]: link }, qty: 1, pricePaise: 1 };
    expect(linePhotoUrls(line, new Map([[product.id, product]]))).toEqual([link]);
  });

  it('shows uploaded photos as links that open full size', () => {
    render(<ReferencePhotos urls={[link]} label="Order reference photo" />);
    const img = screen.getByAltText('Order reference photo 1');
    expect(img.closest('a')?.getAttribute('href')).toBe(link);
    expect(img.closest('a')?.getAttribute('rel')).toContain('noreferrer');
  });

  it('WhatsApp enquiry text carries real photo links', () => {
    const url = buildWhatsAppEnquiryUrl(config, {
      id: 'e1',
      shopSlug: 'eroor-demo',
      status: 'new',
      createdAt: '2026-12-10T00:00:00Z',
      occasion: 'Birthday',
      neededDate: '2026-12-20',
      weightKg: 1,
      flavour: 'Chocolate',
      eggless: false,
      notes: '',
      photoUrls: [link],
      method: 'pickup',
      customerName: 'Asha',
      whatsapp: '9000000002',
    });
    expect(decodeURIComponent(url)).toContain(link);
  });
});
