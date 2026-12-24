import { describe, expect, it, vi } from 'vitest';
import { pushSenderFromEnv, pushToShop, type PushMessage } from '@/lib/server/push';
import { handleRemovePushSubscription, handleSavePushSubscription, type PushSubscriptionDeps } from '@/lib/server/push-subscriptions';
import { keyBytes } from '@/lib/push-client';

const message: PushMessage = { title: 'New order A1', body: 'Asha', url: 'https://example.test/s/x/kitchen' };
const sub = (endpoint: string) => ({ endpoint, p256dh: 'k', auth: 'a' });

describe('C3: phone order alerts', () => {
  it('stays off until all three alert keys are set', () => {
    expect(pushSenderFromEnv({})).toBeNull();
    expect(pushSenderFromEnv({ NEXT_PUBLIC_VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'q' })).toBeNull();
    expect(pushSenderFromEnv({ NEXT_PUBLIC_VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'q', VAPID_SUBJECT: 'mailto:a@b.c' })).not.toBeNull();
  });

  it('rings every saved phone, forgets phones that have gone, and never throws', async () => {
    const send = vi.fn(async (s: { endpoint: string }) => {
      if (s.endpoint.endsWith('gone')) return 'gone' as const;
      if (s.endpoint.endsWith('broken')) throw new Error('push service down');
      return 'sent' as const;
    });
    const forget = vi.fn(async () => {});
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const sent = await pushToShop(
      send,
      async () => [sub('https://p/ok'), sub('https://p/gone'), sub('https://p/broken')],
      forget,
      message,
    );
    expect(sent).toBe(1);
    expect(forget).toHaveBeenCalledWith('https://p/gone');
    await expect(pushToShop(send, async () => { throw new Error('db down'); }, forget, message)).resolves.toBe(0);
    errors.mockRestore();
  });

  it('saves a phone only for the shop staff', async () => {
    const deps: PushSubscriptionDeps = {
      userId: async () => 'u1',
      isStaff: async (slug) => slug === 'mine',
      shopId: async () => 'shop-1',
      save: vi.fn(async () => {}),
      remove: vi.fn(async () => {}),
    };
    const body = { endpoint: 'https://push.example/abc', keys: { p256dh: 'k', auth: 'a' } };
    expect((await handleSavePushSubscription(deps, 'other', body)).status).toBe(403);
    expect((await handleSavePushSubscription(deps, 'mine', { endpoint: 'http://insecure' })).status).toBe(400);
    expect((await handleSavePushSubscription(deps, 'mine', body)).status).toBe(201);
    expect(deps.save).toHaveBeenCalledWith({ shopId: 'shop-1', userId: 'u1', endpoint: body.endpoint, p256dh: 'k', auth: 'a' });
    expect((await handleRemovePushSubscription(deps, 'mine', { endpoint: body.endpoint })).status).toBe(200);
    expect(deps.remove).toHaveBeenCalledWith('u1', body.endpoint);
    const signedOut = { ...deps, userId: async () => null };
    expect((await handleSavePushSubscription(signedOut, 'mine', body)).status).toBe(403);
  });

  it('turns the public key into bytes for the browser', () => {
    expect(Array.from(keyBytes('AQID'))).toEqual([1, 2, 3]);
    expect(Array.from(keyBytes('-_8'))).toEqual([251, 255]);
  });
});

describe('C6: delete my shop', () => {
  it('needs the owner and the exact link name, then removes the shop and its files', async () => {
    const { handleDeleteShop } = await import('@/lib/server/delete-shop');
    const deps = {
      userId: async () => 'owner-1' as string | null,
      ownedShopId: async (slug: string, user: string) => (slug === 'asha-bakes' && user === 'owner-1' ? 'shop-1' : null),
      deleteShopRow: vi.fn(async () => {}),
      removeFiles: vi.fn(async () => {}),
    };
    expect((await handleDeleteShop(deps, 'asha-bakes', { confirmSlug: 'asha' })).status).toBe(400);
    expect((await handleDeleteShop({ ...deps, userId: async () => 'someone' }, 'asha-bakes', { confirmSlug: 'asha-bakes' })).status).toBe(403);
    expect(deps.deleteShopRow).not.toHaveBeenCalled();
    expect((await handleDeleteShop(deps, 'asha-bakes', { confirmSlug: ' Asha-Bakes ' })).status).toBe(200);
    expect(deps.deleteShopRow).toHaveBeenCalledWith('shop-1');
    expect(deps.removeFiles).toHaveBeenCalledWith('shop-1');
  });
});
