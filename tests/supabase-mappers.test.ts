import { describe, expect, it } from 'vitest';
import {
  enquiryFromRow,
  enquiryToRow,
  orderFromRow,
  orderToRow,
  productFromRow,
  shopFromRow,
  type EnquiryRow,
  type OrderRow,
} from '@/lib/repo/supabase-mappers';
import type { Enquiry, Order } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

const ORDER: Order = {
  id: '0b6f7a8e-3c1d-4f2a-9b7e-1a2b3c4d5e6f',
  shopSlug: 'eroor-demo',
  code: 'ED-4F88',
  accessToken: 'abcdefghijklmnopqrstuvwxyz012345',
  status: 'confirmed',
  paymentStatus: 'deposit_paid',
  paidPaise: 20000,
  depositPaise: 20000,
  customerName: 'Demo Customer',
  whatsapp: '9000000002',
  note: 'Ring the bell',
  method: 'delivery',
  zone: 'eroor-tripunithura',
  address: '12 Placeholder Lane',
  landmark: 'Near the demo temple',
  fulfilDate: '2026-12-16',
  slotId: 'afternoon',
  lines: [
    { type: 'box', boxId: 'box-a', size: 4, items: [{ productId: 'p1', qty: 4 }], pricePaise: 50000 },
    { type: 'options', productId: 'p2', choices: { size: 'large', eggless: true }, qty: 1, pricePaise: 65000 },
    { type: 'simple', productId: 'p3', qty: 2, pricePaise: 76000 },
  ],
  subtotalPaise: 191000,
  deliveryPaise: 4000,
  totalPaise: 195000,
  source: 'site',
  createdAt: '2026-12-15T04:30:00.000Z',
  confirmedAt: '2026-12-15T05:00:00.000Z',
  statusChangedAt: '2026-12-15T05:00:00.000Z',
};

const ENQUIRY: Enquiry = {
  id: '5d2c1b0a-9e8f-4a7b-8c6d-5e4f3a2b1c0d',
  shopSlug: 'eroor-demo',
  status: 'quoted',
  occasion: 'birthday',
  neededDate: '2026-12-20',
  servings: 20,
  weightKg: 2,
  budget: 'around 2000',
  flavour: 'Chocolate',
  eggless: true,
  notes: 'Two tiers',
  photoUrls: ['https://example.invalid/a.jpg', 'https://example.invalid/b.jpg'],
  method: 'pickup',
  customerName: 'Demo Customer',
  whatsapp: '9000000002',
  quotePaise: 240000,
  depositPaise: 100000,
  quoteNote: 'Includes topper',
  createdAt: '2026-12-15T04:30:00.000Z',
  quotedAt: '2026-12-15T06:00:00.000Z',
};

describe('supabase mappers', () => {
  it('order row round-trips', () => {
    const row = orderToRow(ORDER);
    expect(orderFromRow(row as OrderRow, 'eroor-demo')).toEqual(ORDER);
  });

  it('order row uses snake_case columns and keeps the rest in details', () => {
    const row = orderToRow(ORDER);
    expect(Object.keys(row).sort()).toEqual(
      [
        'access_token', 'code', 'deposit_paise', 'delivery_paise', 'details', 'fulfil_date', 'id',
        'paid_paise', 'payment_status', 'slot_id', 'source', 'status', 'subtotal_paise', 'total_paise',
      ].sort(),
    );
    expect(row.details).not.toHaveProperty('shopSlug');
    expect(row.details).not.toHaveProperty('accessToken');
  });

  it('order columns win over keys smuggled into details', () => {
    const row = orderToRow(ORDER) as OrderRow;
    const tampered = { ...row, details: { ...(row.details as object), status: 'handed', totalPaise: 1 } };
    const order = orderFromRow(tampered as OrderRow, 'eroor-demo');
    expect(order.status).toBe('confirmed');
    expect(order.totalPaise).toBe(195000);
  });

  it('enquiry row round-trips', () => {
    const row = enquiryToRow(ENQUIRY);
    expect(enquiryFromRow(row as EnquiryRow, 'eroor-demo')).toEqual(ENQUIRY);
  });

  it('enquiry without a quote round-trips without quote keys', () => {
    const unquoted: Enquiry = { ...ENQUIRY, status: 'new' };
    delete unquoted.quotePaise;
    delete unquoted.depositPaise;
    delete unquoted.quoteNote;
    delete unquoted.quotedAt;
    const back = enquiryFromRow(enquiryToRow(unquoted) as EnquiryRow, 'eroor-demo');
    expect(back).toEqual(unquoted);
    expect(back).not.toHaveProperty('quotePaise');
  });

  it('shopFromRow rejects invalid config', () => {
    expect(() => shopFromRow({ config: { slug: 'x' } })).toThrow();
  });

  it('shopFromRow takes id and slug from the row, not the editable config', () => {
    const shop = shopFromRow({
      id: '7e57ab1e-0000-4000-8000-000000000001',
      slug: 'eroor-demo',
      config: { ...config, id: 'spoofed', slug: 'someone-else' },
    });
    expect(shop.id).toBe('7e57ab1e-0000-4000-8000-000000000001');
    expect(shop.slug).toBe('eroor-demo');
  });

  it('productFromRow parses details and takes the id from product_id', () => {
    const product = productFromRow({ product_id: products[0].id, details: { ...products[0], id: 'spoofed' } });
    expect(product).toEqual(products[0]);
    expect(() => productFromRow({ details: { id: 'x' } })).toThrow();
  });
});
