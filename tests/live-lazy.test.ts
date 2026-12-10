import { describe, expect, it, vi } from 'vitest';

const createLiveRepositories = vi.fn();
vi.mock('@/lib/repo/supabase', () => ({ createLiveRepositories }));

describe('lazy live repositories', () => {
  it('retries loading after a failed load instead of caching the failure', async () => {
    const { createLazyLiveOrderRepository } = await import('@/lib/repo/live-lazy');
    createLiveRepositories
      .mockImplementationOnce(() => {
        throw new Error('chunk failed to load');
      })
      .mockImplementation(() => ({ shop: {}, order: { listOrders: async () => ['ok'] } }));

    const repo = createLazyLiveOrderRepository();
    await expect(repo.listOrders('eroor-demo')).rejects.toThrow('chunk failed to load');
    await expect(repo.listOrders('eroor-demo')).resolves.toEqual(['ok']);
    await expect(repo.listOrders('eroor-demo')).resolves.toEqual(['ok']);
    expect(createLiveRepositories).toHaveBeenCalledTimes(2);
  });
});
