import { describe, expect, it } from 'vitest';
import { recalculateOrderTotals } from '@/lib/pricing';
import { describeTrayLine } from '@/lib/tray-format';
import { buildWhatsAppOrderUrl } from '@/lib/whatsapp';
import type { Order, TrayLine } from '@/lib/types';
import robots from '@/app/robots';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

const ROLLS = 'wheat-cinnamon-rolls-4';
const rolls: TrayLine = { type: 'simple', productId: ROLLS, qty: 2, pricePaise: 0 };
const box: TrayLine = {
  type: 'box',
  boxId: 'tasting-box',
  size: 4,
  items: [{ productId: 'macaron-pistachio-rose', qty: 4 }],
  pricePaise: 0,
};
const productMap = new Map(products.map((p) => [p.id, p]));
const boxMap = new Map(config.boxes.map((b) => [b.id, b]));

describe('item names on order lines', () => {
  it('recalculateOrderTotals copies names onto canonical lines', () => {
    const { lines } = recalculateOrderTotals(config, products, [rolls, box], 'pickup');
    expect(lines[0]).toMatchObject({ name: 'Whole-Wheat Cinnamon Rolls (Pack of 4)' });
    expect(lines[1]).toMatchObject({ name: 'Build-Your-Own Dessert Box', items: [{ name: 'Pistachio & Rose Macaron' }] });
  });

  it('a hidden or renamed item still shows the name it was ordered under', () => {
    const { lines } = recalculateOrderTotals(config, products, [rolls], 'pickup');
    const withoutRolls = new Map([...productMap].filter(([id]) => id !== ROLLS));
    expect(describeTrayLine(lines[0], withoutRolls, boxMap).title).toBe('Whole-Wheat Cinnamon Rolls (Pack of 4)');
    const renamed = new Map(productMap).set(ROLLS, { ...productMap.get(ROLLS)!, name: 'New name' });
    expect(describeTrayLine(lines[0], renamed, boxMap).title).toBe('Whole-Wheat Cinnamon Rolls (Pack of 4)');
  });

  it('old lines without a name fall back to the product', () => {
    expect(describeTrayLine(rolls, productMap, boxMap).title).toBe('Whole-Wheat Cinnamon Rolls (Pack of 4)');
  });

  it('the WhatsApp message keeps the ordered name', () => {
    const { lines } = recalculateOrderTotals(config, products, [rolls], 'pickup');
    const order = { code: 'ED-0001', lines, slotId: null, method: 'pickup', fulfilDate: '2026-12-16' } as unknown as Order;
    const url = buildWhatsAppOrderUrl(config, { ...order, customerName: 'Asha', totalPaise: 76000, subtotalPaise: 76000, deliveryPaise: 0 } as Order, [], 'https://x.example');
    expect(decodeURIComponent(url)).toContain('Whole-Wheat Cinnamon Rolls (Pack of 4)');
  });
});

describe('robots', () => {
  it('keeps private pages out of search', () => {
    const rules = robots().rules;
    const disallow = (Array.isArray(rules) ? rules[0] : rules).disallow;
    expect(disallow).toEqual(expect.arrayContaining(['/s/*/kitchen', '/s/*/order/', '/api/', '/login', '/signup']));
  });
});
