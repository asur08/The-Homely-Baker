import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';
import { buildSiteOrder } from '@/lib/build-order';
import { recalculateOrderTotals } from '@/lib/pricing';
import { orderFromRow, orderToRow, type OrderRow } from '@/lib/repo/supabase-mappers';
import type { TrayLine } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { MID_PIN, NEAR_PIN, NEAR_PINCODE } from './fixtures/delivery-pins';

// The full path a live order takes: server builds it -> JSON over the wire -> place_order ->
// customer reads it back through get_order_for_customer -> the client maps it to an Order again.
describe('order seam: buildSiteOrder -> place_order -> get_order_for_customer', () => {
  let db: PGlite;
  let shopId: string;

  beforeAll(async () => {
    db = await createTestDb();
    const shop = await db.query<{ id: string }>(
      `insert into shops (slug, config, copy, active) values ('eroor-demo', '{}', '{}', true) returning id`,
    );
    shopId = shop.rows[0].id;
  }, 30_000);

  afterAll(() => db?.close());

  it('round-trips a delivery order with option and box lines unchanged', async () => {
    const box = config.boxes[0];
    const size = box.sizes[0];
    const boxProduct = products.find((p) => p.boxGroup === box.group)!;
    const lines: TrayLine[] = [
      {
        type: 'options',
        productId: 'signature-celebration-cake',
        choices: { weight: '1', flavour: 'biscoff', eggless: true, message: 'Happy Birthday' },
        qty: 1,
        pricePaise: 1,
      },
      {
        type: 'box',
        boxId: box.id,
        size: size.size,
        items: [{ productId: boxProduct.id, qty: size.size }],
        pricePaise: 1,
      },
    ];
    const input = {
      customerName: 'Demo Customer',
      whatsapp: '9000000002',
      method: 'delivery' as const,
      pin: MID_PIN,
      pincode: NEAR_PINCODE,
      address: 'Demo Street 4',
      landmark: 'Near the demo park',
      note: 'Ring twice',
      fulfilDate: '2026-12-20',
      slotId: 'afternoon',
      lines,
    };
    const order = buildSiteOrder({
      id: '5b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d',
      shopSlug: 'eroor-demo',
      code: 'ED-SEAM',
      accessToken: 'abcdefghijklmnopqrstuvwxyz012345',
      input,
      totals: recalculateOrderTotals(config, products, lines, 'delivery', { pin: MID_PIN }),
      now: '2026-12-19T04:30:00.000Z',
    });
    expect(order.deliveryPaise).toBeGreaterThan(0);

    const wire = JSON.parse(JSON.stringify(orderToRow(order)));
    await withRole(db, 'service_role', null, (tx) =>
      tx.query('select place_order($1, $2, 10)', [shopId, JSON.stringify(wire)]),
    );

    const fetched = await withRole(db, 'anon', null, async (tx) => {
      const r = await tx.query<{ o: OrderRow | null }>('select get_order_for_customer($1, $2, $3) as o', [
        'eroor-demo',
        'ed-seam',
        order.accessToken,
      ]);
      return r.rows[0].o;
    });
    expect(fetched).not.toBeNull();
    expect(orderFromRow(fetched!, 'eroor-demo')).toEqual(order);
  });
});
