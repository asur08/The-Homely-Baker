import { describe, expect, it, vi } from 'vitest';
import { isOwnPhotoUrl, photoPath, photoPublicBase } from '@/lib/photos';
import { handleCreateEnquiry, type EnquiryDeps } from '@/lib/server/create-enquiry';
import { handleCreateOrder, type OrderDeps } from '@/lib/server/create-order';
import { handleCreateUpload, type UploadDeps } from '@/lib/server/uploads';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

const SB = 'https://proj.supabase.co';
const SHOP = '7e57ab1e-0000-4000-8000-000000000001';
const OTHER = '7e57ab1e-0000-4000-8000-000000000002';
const PHOTO_ID = '0f0f0f0f-1111-4222-8333-444444444444';
const own = (shop = SHOP, kind: 'reference' | 'product' = 'reference') =>
  `${photoPublicBase(SB)}${photoPath(shop, kind, PHOTO_ID, 'image/jpeg')}`;

describe('isOwnPhotoUrl', () => {
  it('accepts a link into this shop folder only', () => {
    expect(own()).toBe(`${SB}/storage/v1/object/public/photos/shops/${SHOP}/reference/${PHOTO_ID}.jpg`);
    expect(isOwnPhotoUrl(own(), SB, SHOP)).toBe(true);
    expect(isOwnPhotoUrl(own(OTHER), SB, SHOP)).toBe(false);
    expect(isOwnPhotoUrl('https://evil.example/x.jpg', SB, SHOP)).toBe(false);
    expect(isOwnPhotoUrl('data:image/jpeg;base64,AAAA', SB, SHOP)).toBe(false);
    expect(isOwnPhotoUrl(`${own()}/../../x`, SB, SHOP)).toBe(false);
    expect(isOwnPhotoUrl(own().replace('.jpg', '.svg'), SB, SHOP)).toBe(false);
  });
});

describe('handleCreateUpload', () => {
  const deps = (isStaff = false): UploadDeps & { createSignedUpload: ReturnType<typeof vi.fn> } => ({
    getShop: async (slug) => (slug === 'eroor-demo' ? { id: SHOP, config, products } : null),
    createSignedUpload: vi.fn(async (path: string) => ({ uploadUrl: `${SB}/storage/v1/object/upload/sign/photos/${path}?token=t` })),
    supabaseUrl: SB,
    isStaff: async () => isStaff,
  });

  it('gives a customer a one-time link for a reference photo in the shop folder', async () => {
    const d = deps();
    const res = await handleCreateUpload(d, 'eroor-demo', { kind: 'reference', contentType: 'image/webp', size: 300_000 });
    expect(res.status).toBe(201);
    const { upload } = res.body as { upload: { uploadUrl: string; publicUrl: string } };
    expect(isOwnPhotoUrl(upload.publicUrl, SB, SHOP)).toBe(true);
    expect(upload.publicUrl).toMatch(/\/reference\/.+\.webp$/);
    expect(d.createSignedUpload).toHaveBeenCalledWith(expect.stringMatching(new RegExp(`^shops/${SHOP}/reference/`)));
  });

  it('refuses big files, non-images and unknown shops', async () => {
    const d = deps();
    expect((await handleCreateUpload(d, 'eroor-demo', { kind: 'reference', contentType: 'image/jpeg', size: 3_000_000 })).status).toBe(400);
    expect((await handleCreateUpload(d, 'eroor-demo', { kind: 'reference', contentType: 'image/svg+xml', size: 10 })).status).toBe(400);
    expect((await handleCreateUpload(d, 'nope', { kind: 'reference', contentType: 'image/jpeg', size: 10 })).status).toBe(404);
    expect(d.createSignedUpload).not.toHaveBeenCalled();
  });

  it('lets only shop staff add menu photos', async () => {
    const body = { kind: 'product', contentType: 'image/jpeg', size: 10 };
    expect((await handleCreateUpload(deps(false), 'eroor-demo', body)).status).toBe(403);
    expect((await handleCreateUpload(deps(true), 'eroor-demo', body)).status).toBe(201);
  });
});

const NOW = new Date('2026-12-15T04:30:00Z');
const baseDeps = (): OrderDeps & EnquiryDeps => ({
  getShop: async () => ({ id: SHOP, config, products }),
  isShopLive: async () => true,
  getSettings: async () => ({ shopSlug: 'eroor-demo', takingOrders: true }),
  listOrdersForDate: async () => [],
  listSoldOut: async () => [],
  placeOrder: async () => undefined,
  insertEnquiry: async () => undefined,
  supabaseUrl: SB,
  now: () => NOW,
});

describe('photo links on enquiries and orders', () => {
  const enquiry = (photoUrls: string[]) => ({
    occasion: 'birthday',
    neededDate: '2026-12-18',
    weightKg: 1,
    flavour: 'Chocolate',
    eggless: false,
    notes: '',
    photoUrls,
    method: 'pickup',
    customerName: 'Asha',
    whatsapp: '9000000002',
  });

  it('enquiry: own links pass, others get 400 bad_photo', async () => {
    expect((await handleCreateEnquiry(baseDeps(), 'eroor-demo', enquiry([own()]))).status).toBe(201);
    for (const bad of ['https://evil.example/a.jpg', own(OTHER), 'data:image/png;base64,AAAA']) {
      const res = await handleCreateEnquiry(baseDeps(), 'eroor-demo', enquiry([bad]));
      expect(res).toMatchObject({ status: 400, body: { code: 'bad_photo' } });
    }
  });

  it('order: a photo option must be an own-storage link', async () => {
    const product = products.find((p) => p.options?.some((g) => g.type === 'photo'))!;
    const photoGroup = product.options!.find((g) => g.type === 'photo')!;
    const order = (value: string) => ({
      customerName: 'Asha',
      whatsapp: '9000000002',
      method: 'pickup',
      fulfilDate: '2026-12-22',
      slotId: config.slots[0].id,
      policyAccepted: true,
      lines: [{ type: 'options', productId: product.id, choices: { [photoGroup.id]: value }, qty: 1, pricePaise: 1 }],
    });
    const bad = await handleCreateOrder(baseDeps(), 'eroor-demo', order('https://evil.example/a.jpg'));
    expect(bad).toMatchObject({ status: 400, body: { code: 'bad_photo' } });
    const inline = await handleCreateOrder(baseDeps(), 'eroor-demo', order('data:image/png;base64,AAAA'));
    expect(inline).toMatchObject({ status: 400, body: { code: 'bad_photo' } });
    const good = await handleCreateOrder(baseDeps(), 'eroor-demo', order(own()));
    expect(good.body).not.toMatchObject({ code: 'bad_photo' });
  });
});
