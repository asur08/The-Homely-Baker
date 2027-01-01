import { describe, expect, it } from 'vitest';
import {
  calculateBoxTotalPaise,
  calculateOpenBoxTotalPaise,
  calculateEnquiryTotalPaise,
  calculateOptionLineUnitPaise,
  isProductAllowedInBox,
  recalculateOrderTotals,
} from '@/lib/pricing';
import {
  ProductSchema,
  ShopConfigSchema,
  SignupInputSchema,
  SimpleProductInputSchema,
} from '@/lib/schemas';
import { buildUpiLink } from '@/lib/upi';
import {
  buildWhatsAppEnquiryUrl,
  buildWhatsAppOrderUrl,
  buildWhatsAppQuoteUrl,
} from '@/lib/whatsapp';
import { generateOrderCode } from '@/lib/order-code';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { validSignup } from '@/tests/fixtures/signup-input';
import type { Enquiry, Product } from '@/lib/types';
import { MID_PIN, NEAR_PIN, NEAR_PINCODE } from './fixtures/delivery-pins';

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
      { pin: NEAR_PIN },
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
    expect(result.deliveryPaise).toBe(4000);
    expect(result.distanceKm).toBe(0.7);
    expect(result.totalPaise).toBe(expectedSubtotal + 4000);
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
        {},
      ),
    ).toThrow(/needs_pin/i);
  });

  it('adds the distance delivery fee to enquiry quote subtotal when delivery is chosen and 0 for pickup', () => {
    const deliveryTotals = calculateEnquiryTotalPaise(
      config,
      250000,
      'delivery',
      { pin: MID_PIN },
    );
    expect(deliveryTotals).toEqual({
      subtotalPaise: 250000,
      deliveryPaise: 7000,
      totalPaise: 250000 + 7000,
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
      deliveryPin: NEAR_PIN,
      pincode: NEAR_PINCODE,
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

  it('prices box lines by sum of selected items (ignoring client pricePaise) and checks allowInBox', () => {
    const boxDef = config.boxes[0];
    const macaron = products.find((p) => p.id === 'macaron-pistachio-rose')!; // 13000
    const cheesecake = products.find((p) => p.id === 'mini-speculoos-cheesecake')!; // 15000
    const simpleBase = products.find((p) => p.orderStyle === 'simple')!;
    const optionsProd = products.find((p) => p.orderStyle === 'options')!;
    const approvedSimple: Product = { ...simpleBase, id: 'approved-simple', pricePaise: 12000, allowInBox: true };
    const unapprovedSimple: Product = { ...simpleBase, id: 'unapproved-simple', allowInBox: false };
    const catalog = [...products, approvedSimple, unapprovedSimple];

    expect(isProductAllowedInBox(macaron, boxDef.group)).toBe(true);
    expect(isProductAllowedInBox({ ...macaron, active: false }, boxDef.group)).toBe(false);
    expect(isProductAllowedInBox(macaron, 'other-group')).toBe(false);
    expect(isProductAllowedInBox(approvedSimple, boxDef.group)).toBe(true);
    expect(isProductAllowedInBox(simpleBase, boxDef.group)).toBe(false);
    expect(isProductAllowedInBox(unapprovedSimple, boxDef.group)).toBe(false);
    expect(isProductAllowedInBox(optionsProd, boxDef.group)).toBe(false);

    const productMap = new Map(catalog.map((p) => [p.id, p]));
    expect(
      calculateBoxTotalPaise(
        [
          { productId: macaron.id, qty: 2 },
          { productId: cheesecake.id, qty: 2 },
        ],
        productMap,
      ),
    ).toBe(56000);

    expect(
      calculateOpenBoxTotalPaise(
        [macaron.id, null, cheesecake.id, 'missing-id'],
        productMap,
      ),
    ).toBe(28000);

    // 2 x 13000 + 2 x 15000 = 56000 (differs from boxDef.sizes[0].pricePaise 52000)
    const mixedResult = recalculateOrderTotals(
      config,
      catalog,
      [
        {
          type: 'box',
          boxId: boxDef.id,
          size: 4,
          items: [
            { productId: macaron.id, qty: 2 },
            { productId: cheesecake.id, qty: 2 },
          ],
          pricePaise: 100,
        },
      ],
      'pickup',
    );
    expect(mixedResult.lines[0].pricePaise).toBe(56000);
    expect(mixedResult.subtotalPaise).toBe(56000);

    // Accepts simple item with allowInBox: true
    const approvedResult = recalculateOrderTotals(
      config,
      catalog,
      [
        {
          type: 'box',
          boxId: boxDef.id,
          size: 4,
          items: [
            { productId: macaron.id, qty: 2 },
            { productId: approvedSimple.id, qty: 2 },
          ],
          pricePaise: 0,
        },
      ],
      'pickup',
    );
    expect(approvedResult.lines[0].pricePaise).toBe(2 * 13000 + 2 * 12000);

    // Rejects simple item without allowInBox: true
    expect(() =>
      recalculateOrderTotals(
        config,
        catalog,
        [
          {
            type: 'box',
            boxId: boxDef.id,
            size: 4,
            items: [{ productId: simpleBase.id, qty: 4 }],
            pricePaise: 0,
          },
        ],
        'pickup',
      ),
    ).toThrow(/box|allowed/i);

    // Rejects options item in box
    expect(() =>
      recalculateOrderTotals(
        config,
        catalog,
        [
          {
            type: 'box',
            boxId: boxDef.id,
            size: 4,
            items: [{ productId: optionsProd.id, qty: 4 }],
            pricePaise: 0,
          },
        ],
        'pickup',
      ),
    ).toThrow(/box|allowed/i);
  });

  it('validates allowInBox on product schemas and openTime/closeTime on shop/signup schemas', () => {
    const simpleProd = products.find((p) => p.orderStyle === 'simple')!;
    expect(ProductSchema.parse({ ...simpleProd, allowInBox: true }).allowInBox).toBe(true);
    expect(ProductSchema.parse({ ...simpleProd, allowInBox: false }).allowInBox).toBe(false);
    expect(ProductSchema.parse(simpleProd).allowInBox).toBeUndefined();

    const simpleInput = validSignup.products[0];
    expect(SimpleProductInputSchema.parse({ ...simpleInput, allowInBox: true }).allowInBox).toBe(true);
    expect(SimpleProductInputSchema.parse({ ...simpleInput, allowInBox: false }).allowInBox).toBe(false);

    const parsedShop = ShopConfigSchema.parse({ ...config, openTime: '10:00', closeTime: '21:00' });
    expect(parsedShop.openTime).toBe('10:00');
    expect(parsedShop.closeTime).toBe('21:00');
    expect(ShopConfigSchema.safeParse({ ...config, openTime: '9am' }).success).toBe(false);
    expect(ShopConfigSchema.safeParse({ ...config, closeTime: '25:00' }).success).toBe(false);

    const parsedSignup = SignupInputSchema.parse({ ...validSignup, openTime: '09:30', closeTime: '20:30' });
    expect(parsedSignup.openTime).toBe('09:30');
    expect(parsedSignup.closeTime).toBe('20:30');
  });
});
