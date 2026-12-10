import { describe, expect, it } from 'vitest';
import { CheckoutInputSchema, EnquiryInputSchema, MAX_LINE_QTY } from '@/lib/schemas';
import { getTrayApi } from '@/lib/tray-store';
import { products } from '@/tenants/eroor-demo/products';

const checkout = (over: Record<string, unknown> = {}) => ({
  customerName: 'Asha',
  whatsapp: '9847012345',
  method: 'pickup',
  fulfilDate: '2026-12-20',
  slotId: null,
  lines: [{ type: 'simple', productId: 'p1', qty: 1, pricePaise: 100 }],
  ...over,
});

const enquiry = (over: Record<string, unknown> = {}) => ({
  occasion: 'Birthday',
  neededDate: '2026-12-20',
  weightKg: 1,
  flavour: 'Chocolate',
  eggless: false,
  notes: '',
  photoUrls: [],
  method: 'pickup',
  customerName: 'Asha',
  whatsapp: '9847012345',
  ...over,
});

describe('checkout limits', () => {
  it('accepts a normal order', () => {
    expect(CheckoutInputSchema.safeParse(checkout()).success).toBe(true);
  });

  it(`refuses more than ${MAX_LINE_QTY} of one item`, () => {
    const r = CheckoutInputSchema.safeParse(
      checkout({ lines: [{ type: 'simple', productId: 'p1', qty: 51, pricePaise: 100 }] }),
    );
    expect(r.success).toBe(false);
  });

  it('refuses more than 30 lines', () => {
    const lines = Array.from({ length: 31 }, (_, i) => ({ type: 'simple', productId: `p${i}`, qty: 1, pricePaise: 1 }));
    expect(CheckoutInputSchema.safeParse(checkout({ lines })).success).toBe(false);
  });

  it('refuses very long names, addresses and notes', () => {
    expect(CheckoutInputSchema.safeParse(checkout({ customerName: 'A'.repeat(61) })).success).toBe(false);
    expect(CheckoutInputSchema.safeParse(checkout({ note: 'n'.repeat(301) })).success).toBe(false);
    expect(
      CheckoutInputSchema.safeParse(checkout({ method: 'delivery', zone: 'z', address: 'a'.repeat(301) })).success,
    ).toBe(false);
  });
});

describe('enquiry limits', () => {
  it('accepts a normal enquiry', () => {
    expect(EnquiryInputSchema.safeParse(enquiry()).success).toBe(true);
  });

  it('refuses a fourth photo, a 60 kg cake and a huge corporate quantity', () => {
    expect(EnquiryInputSchema.safeParse(enquiry({ photoUrls: ['a', 'b', 'c', 'd'] })).success).toBe(false);
    expect(EnquiryInputSchema.safeParse(enquiry({ weightKg: 60 })).success).toBe(false);
    expect(EnquiryInputSchema.safeParse(enquiry({ quantity: 10_000 })).success).toBe(false);
  });
});

describe('tray quantity cap', () => {
  it(`never lets one item go past ${MAX_LINE_QTY}`, () => {
    const tray = getTrayApi('limit-shop');
    const item = products.find((p) => p.orderStyle === 'simple')!;
    tray.setSimpleQty(item.id, 80, item.pricePaise);
    const line = getTrayApi('limit-shop').lines.find((l) => l.type === 'simple' && l.productId === item.id);
    expect(line?.type === 'simple' && line.qty).toBe(MAX_LINE_QTY);
    tray.addSimple(item);
    const again = getTrayApi('limit-shop').lines.find((l) => l.type === 'simple' && l.productId === item.id);
    expect(again?.type === 'simple' && again.qty).toBe(MAX_LINE_QTY);
  });
});
