// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { createSupabaseOrderRepository } from '@/lib/repo/supabase';
import { getOrderRepository } from '@/lib/repo';
import { slotsFromCounts } from '@/lib/slots';
import { config } from '@/tenants/eroor-demo/config';
import { fakeClient } from './fixtures/fake-supabase';

describe('slot availability', () => {
  beforeEach(() => window.localStorage.clear());

  it('slotsFromCounts turns counts into remaining places', () => {
    const first = config.slots[0];
    const capacity = first.capacity ?? 10;
    const slots = slotsFromCounts(config, { [first.id]: capacity, unknown: 3 });
    expect(slots[0]).toEqual({ id: first.id, label: first.label, remaining: 0, full: true });
    expect(slots.slice(1).every((s) => !s.full && s.remaining === (config.slots.find((c) => c.id === s.id)?.capacity ?? 10))).toBe(true);
  });

  it('demo getAvailability counts non-cancelled orders for the day', async () => {
    const repo = getOrderRepository();
    const slot = config.slots[0].id;
    const line = { type: 'simple' as const, productId: 'wheat-cinnamon-rolls-4', qty: 1, pricePaise: 38000 };
    const base = { customerName: 'Asha', whatsapp: '919000000002', method: 'pickup' as const, slotId: slot, lines: [line] };
    const a = await repo.createOrder('eroor-demo', { ...base, fulfilDate: '2026-12-20' });
    await repo.createOrder('eroor-demo', { ...base, fulfilDate: '2026-12-20' });
    await repo.createOrder('eroor-demo', { ...base, fulfilDate: '2026-12-21' });
    await repo.updateOrderStatus('eroor-demo', a.id, 'cancelled');
    expect(await repo.getAvailability('eroor-demo', '2026-12-20')).toEqual({
      bookedBySlot: { [slot]: 1 },
      soldOutProductIds: [],
    });
  });

  it('live getAvailability calls the public function', async () => {
    const { client, rpcCalls } = fakeClient(
      () => ({ data: null, error: null }),
      () => ({ data: { bookedBySlot: { morning: 2 }, soldOutProductIds: ['plum'] }, error: null }),
    );
    const repo = createSupabaseOrderRepository(client);
    expect(await repo.getAvailability('eroor-demo', '2026-12-20')).toEqual({
      bookedBySlot: { morning: 2 },
      soldOutProductIds: ['plum'],
    });
    expect(rpcCalls[0]).toEqual(['get_slot_availability', { p_slug: 'eroor-demo', p_date: '2026-12-20' }]);
  });

  it('live getAvailability treats an unknown shop as empty', async () => {
    const { client } = fakeClient(() => ({ data: null, error: null }));
    const repo = createSupabaseOrderRepository(client);
    expect(await repo.getAvailability('nope', '2026-12-20')).toEqual({ bookedBySlot: {}, soldOutProductIds: [] });
  });
});
