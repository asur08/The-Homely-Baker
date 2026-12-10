import { describe, expect, it } from 'vitest';
import {
  calculateEnquiryTotalPaise,
  calculateOptionLineUnitPaise,
  recalculateOrderTotals,
} from '@/lib/pricing';
import { buildUpiLink } from '@/lib/upi';
import {
  buildWhatsAppEnquiryUrl,
  buildWhatsAppOrderUrl,
  buildWhatsAppQuoteUrl,
} from '@/lib/whatsapp';
import { generateOrderCode } from '@/lib/order-code';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import type { Enquiry } from '@/lib/types';

describe('pricing, order codes, UPI and WhatsApp builders', () => {
  it('recomputes tray line prices from canonical config/products and ignores tampered client prices', () => {
    const simpleProd = products.find((p) => p.orderStyle === 'simple')!;
    const optProd = products.find((p) => p.orderStyle === 'options')!;
    const boxDef = config.boxes[0];
    const boxProd = products.find((p) => p.boxGroup === boxDef.group)!;

    const result = recalculateOrderTotals(
      config,
      products,
      [
        { type: 'simple', productId: simpleProd.id, qty: 2, pricePaise: 100 },
        {
          type: 'box',
          boxId: boxDef.id,
          size: boxDef.sizes[0].size,
          items: [{ productId: boxProd.id, qty: boxDef.sizes[0].size }],
          pricePaise: 100,
        },
        {
          type: 'options',
          productId: optProd.id,
          choices: { weight: '1', flavour: 'biscoff', eggless: true, message: 'Happy Bday' },
          qty: 2,
          pricePaise: 100,
        },
      ],
      'delivery',
      config.deliveryZones[0].id,
    );

    const expectedSimpleLine = simpleProd.pricePaise * 2;
    const expectedBoxLine = boxDef.sizes[0].pricePaise;
    const expectedOptUnit = calculateOptionLineUnitPaise(optProd, {
      weight: '1',
      flavour: 'biscoff',
      eggless: true,
      message: 'Happy Bday',
    });
    const expectedOptLine = expectedOptUnit * 2;
    const expectedSubtotal = expectedSimpleLine + expectedBoxLine + expectedOptLine;

    expect(expectedOptUnit).toBe(75000 + 65000 + 15000 + 8000);
    expect(result.lines[0].pricePaise).toBe(expectedSimpleLine);
    expect(result.lines[1].pricePaise).toBe(expectedBoxLine);
    expect(result.lines[2].pricePaise).toBe(expectedOptLine);
    expect(result.subtotalPaise).toBe(expectedSubtotal);
    expect(result.deliveryPaise).toBe(config.deliveryZones[0].feePaise);
    expect(result.totalPaise).toBe(expectedSubtotal + config.deliveryZones[0].feePaise);
  });

  it('throws explicit validation errors on invalid products, box counts, missing required options, or invalid zones', () => {
    const optProd = products.find((p) => p.orderStyle === 'options')!;
    const boxDef = config.boxes[0];
    const boxProd = products.find((p) => p.boxGroup === boxDef.group)!;
    const simpleProd = products.find((p) => p.orderStyle === 'simple')!;

    expect(() =>
      recalculateOrderTotals(
        config,
        products,
        [{ type: 'simple', productId: 'missing-id', qty: 1, pricePaise: 0 }],
        'pickup',
      ),
    ).toThrow(/product/i);

    expect(() =>
      recalculateOrderTotals(
        config,
        products,
        [
          {
            type: 'box',
            boxId: boxDef.id,
            size: boxDef.sizes[0].size,
            items: [{ productId: boxProd.id, qty: boxDef.sizes[0].size - 1 }],
            pricePaise: 0,
          },
        ],
        'pickup',
      ),
    ).toThrow(/box/i);

    expect(() =>
      recalculateOrderTotals(
        config,
        products,
        [
          {
            type: 'box',
            boxId: boxDef.id,
            size: 99,
            items: [{ productId: boxProd.id, qty: 99 }],
            pricePaise: 0,
          },
        ],
        'pickup',
      ),
    ).toThrow(/size/i);

    expect(() =>
      recalculateOrderTotals(
        config,
        products,
        [
          {
            type: 'options',
            productId: optProd.id,
            choices: { weight: '1', eggless: true },
            qty: 1,
            pricePaise: 0,
          },
        ],
        'pickup',
      ),
    ).toThrow(/required|flavour/i);

    expect(() =>
      recalculateOrderTotals(
        config,
        products,
        [{ type: 'simple', productId: simpleProd.id, qty: 1, pricePaise: 0 }],
        'delivery',
        'nonexistent-zone',
      ),
    ).toThrow(/zone/i);
  });

  it('adds zone delivery fee to enquiry quote subtotal when delivery is chosen and 0 for pickup', () => {
    const deliveryTotals = calculateEnquiryTotalPaise(
      config,
      250000,
      'delivery',
      config.deliveryZones[0].id,
    );
    expect(deliveryTotals).toEqual({
      subtotalPaise: 250000,
      deliveryPaise: config.deliveryZones[0].feePaise,
      totalPaise: 250000 + config.deliveryZones[0].feePaise,
    });

    const pickupTotals = calculateEnquiryTotalPaise(config, 250000, 'pickup');
    expect(pickupTotals).toEqual({
      subtotalPaise: 250000,
      deliveryPaise: 0,
      totalPaise: 250000,
    });
  });

  it('builds UPI deep link for deposit first, then balance, then full total', () => {
    const dep = buildUpiLink(config, {
      code: 'ED-4F88',
      totalPaise: 250000,
      depositPaise: 100000,
      paidPaise: 0,
      paymentStatus: 'unpaid',
    });
    expect(dep.amountRupees).toBe(1000);
    expect(dep.url).toContain('upi://pay?');
    expect(dep.url).toContain('am=1000');
    expect(dep.url).toContain('cu=INR');
    expect(dep.url).toContain('tn=ED-4F88');

    const bal = buildUpiLink(config, {
      code: 'ED-4F88',
      totalPaise: 250000,
      depositPaise: 100000,
      paidPaise: 100000,
      paymentStatus: 'deposit_paid',
    });
    expect(bal.amountRupees).toBe(1500);
    expect(bal.url).toContain('am=1500');

    const full = buildUpiLink(config, {
      code: 'ED-4F88',
      totalPaise: 250000,
      depositPaise: 0,
      paidPaise: 0,
      paymentStatus: 'unpaid',
    });
    expect(full.amountRupees).toBe(2500);
    expect(full.url).toContain('am=2500');

    const overpaid = buildUpiLink(config, {
      code: 'ED-4F88',
      totalPaise: 250000,
      depositPaise: 100000,
      paidPaise: 260000,
      paymentStatus: 'deposit_paid',
    });
    expect(overpaid.amountRupees).toBe(0);
    expect(overpaid.url).toContain('am=0');
  });

  it('generates unambiguous order codes without 0/O/1/I/L and avoids collisions', () => {
    for (let i = 0; i < 25; i++) {
      const code = generateOrderCode('ED');
      expect(code).toMatch(/^ED-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/);
      expect(code).not.toMatch(/[01ILO]/);
    }

    const existing = new Set<string>(['ED-2222']);
    const nextCode = generateOrderCode('ED', existing);
    expect(nextCode).not.toBe('ED-2222');
  });

  it('builds wa.me URLs for orders, enquiries, and quotes', () => {
    const code = 'ED-4F88';
    const simpleProd = products.find((p) => p.orderStyle === 'simple')!;
    const optProd = products.find((p) => p.orderStyle === 'options')!;
    const boxDef = config.boxes[0];
    const boxProd = products.find((p) => p.boxGroup === boxDef.group)!;

    const orderUrl = buildWhatsAppOrderUrl(
      config,
      {
        id: '1',
        shopSlug: config.slug,
        code,
        accessToken: 'tok',
        status: 'new',
        paymentStatus: 'unpaid',
        paidPaise: 0,
        depositPaise: 0,
        customerName: 'Meera',
        whatsapp: '9876543210',
        method: 'pickup',
        fulfilDate: '2026-12-10',
        slotId: null,
        lines: [
          { type: 'simple', productId: simpleProd.id, qty: 1, pricePaise: simpleProd.pricePaise },
          {
            type: 'options',
            productId: optProd.id,
            choices: { weight: '1', flavour: 'truffle', eggless: true, message: 'Happy Bday' },
            qty: 1,
            pricePaise: 148000,
          },
          {
            type: 'box',
            boxId: boxDef.id,
            size: boxDef.sizes[0].size,
            items: [{ productId: boxProd.id, qty: boxDef.sizes[0].size }],
            pricePaise: boxDef.sizes[0].pricePaise,
          },
        ],
        subtotalPaise: simpleProd.pricePaise + 148000 + boxDef.sizes[0].pricePaise,
        deliveryPaise: 0,
        totalPaise: simpleProd.pricePaise + 148000 + boxDef.sizes[0].pricePaise,
        source: 'site',
        createdAt: new Date().toISOString(),
        statusChangedAt: new Date().toISOString(),
      },
      products,
      'https://cakes.example.com',
    );
    expect(orderUrl).toContain(`https://wa.me/${config.whatsapp}?text=`);
    expect(orderUrl).toContain(code);
    const decodedOrder = decodeURIComponent(orderUrl);
    expect(decodedOrder).toContain(simpleProd.name);
    expect(decodedOrder).toContain(boxDef.name);
    expect(decodedOrder).toContain('To be confirmed');

    const enquiry: Enquiry = {
      id: 'enq-1',
      shopSlug: config.slug,
      status: 'quoted',
      occasion: 'Birthday',
      neededDate: '2026-12-15',
      weightKg: 2,
      flavour: 'Belgian Chocolate',
      eggless: true,
      notes: 'Pastel floral theme',
      photoUrls: [],
      method: 'delivery',
      zone: config.deliveryZones[0].id,
      address: 'Demo Street 4',
      customerName: 'Arjun',
      whatsapp: '9876543210',
      quotePaise: 320000,
      depositPaise: 100000,
      quoteNote: 'Includes sugar flowers',
      createdAt: new Date().toISOString(),
    };

    const enqUrl = buildWhatsAppEnquiryUrl(config, enquiry);
    expect(enqUrl).toContain(`https://wa.me/${config.whatsapp}?text=`);
    expect(decodeURIComponent(enqUrl)).toContain('Arjun');

    const quoteUrl = buildWhatsAppQuoteUrl(config, enquiry, {
      order: { code, accessToken: 'tok' },
      origin: 'https://cakes.example.com',
    });
    expect(quoteUrl).toContain('https://wa.me/919876543210?text=');
    const decodedQuote = decodeURIComponent(quoteUrl);
    expect(decodedQuote).toContain(code);
    expect(decodedQuote).toContain('3,240');
  });

  it('order message never claims a photo was attached', () => {
    const optProd = products.find((p) => p.options?.some((o) => o.type === 'photo'))!;
    const url = buildWhatsAppOrderUrl(
      config,
      {
        id: '2',
        shopSlug: config.slug,
        code: 'ED-1234',
        accessToken: 'tok',
        status: 'new',
        paymentStatus: 'unpaid',
        paidPaise: 0,
        depositPaise: 0,
        customerName: 'Meera',
        whatsapp: '9876543210',
        method: 'pickup',
        fulfilDate: '2026-12-10',
        slotId: null,
        lines: [
          {
            type: 'options',
            productId: optProd.id,
            choices: { photo: 'data:image/jpeg;base64,AAA' },
            qty: 1,
            pricePaise: 100000,
          },
        ],
        subtotalPaise: 100000,
        deliveryPaise: 0,
        totalPaise: 100000,
        source: 'site',
        createdAt: new Date().toISOString(),
        statusChangedAt: new Date().toISOString(),
      },
      products,
      'https://cakes.example.com',
    );
    const decoded = decodeURIComponent(url);
    expect(decoded).not.toContain('attached');
    expect(decoded).toContain("Reference photo: I'll share it in this chat");
  });

  it('enquiry message mentions reference photos', () => {
    const base: Enquiry = {
      id: 'enq-2',
      shopSlug: config.slug,
      status: 'new',
      occasion: 'Birthday',
      neededDate: '2026-12-15',
      weightKg: 2,
      flavour: 'Belgian Chocolate',
      eggless: true,
      notes: 'Pastel floral theme',
      photoUrls: ['a', 'b'],
      method: 'pickup',
      customerName: 'Arjun',
      whatsapp: '9876543210',
      createdAt: new Date().toISOString(),
    };
    expect(decodeURIComponent(buildWhatsAppEnquiryUrl(config, base))).toContain(
      "Reference photos (2): I'll share them in this chat",
    );
    expect(
      decodeURIComponent(buildWhatsAppEnquiryUrl(config, { ...base, photoUrls: [] })),
    ).not.toContain('Reference photo');
  });
});
