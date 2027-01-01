import { describe, expect, it } from 'vitest';
import {
  bandsProblem,
  deliveryKm,
  deliveryModeFor,
  mapsLinkFor,
  maxDeliveryKm,
  needsDeliveryPin,
  quoteDelivery,
  straightLineKm,
  withBandIds,
} from '@/lib/delivery';
import { applyDeliveryFee, deliveryFeeBlock } from '@/lib/delivery-fee';
import { deliveryAreaFromShop, emptyDeliveryArea, parseDeliveryArea } from '@/lib/delivery-area-form';
import { DeliveryPriceError, recalculateOrderTotals } from '@/lib/pricing';
import { OrderRejection, validateOrderRequest } from '@/lib/order-validation';
import { buildSiteOrder } from '@/lib/build-order';
import { pincodeCentroid, pincodeOffKm } from '@/lib/server/pincodes';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import type { Order, ShopConfig } from '@/lib/types';
import { FAR_PIN, MID_PIN, NEAR_PIN, NEAR_PINCODE } from './fixtures/delivery-pins';

// Delivery by distance: the shop's spot and bands set the fee from the customer's pin, and a pin
// beyond the last band can't get delivery (a Kochi customer can't order delivery from far away).

const simple = products.find((p) => p.orderStyle === 'simple')!;
const lines = [{ type: 'simple' as const, productId: simple.id, qty: 2, pricePaise: 1 }];

describe('distance', () => {
  it('measures straight lines and adds the road allowance', () => {
    expect(straightLineKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.2, 0);
    // Kochi to Mumbai is about 1,050 km as the crow flies.
    expect(straightLineKm({ lat: 9.9816, lng: 76.2999 }, FAR_PIN)).toBeGreaterThan(1000);
    expect(deliveryKm(config.location!, NEAR_PIN)).toBe(0.7);
    expect(deliveryKm(config.location!, MID_PIN)).toBe(4.7);
  });

  it('makes a Maps link for a pin', () => {
    expect(mapsLinkFor({ lat: 9.965, lng: 76.3305 })).toBe(
      'https://www.google.com/maps/search/?api=1&query=9.965000,76.330500',
    );
  });
});

describe('quoteDelivery', () => {
  it('picks the band the distance falls in', () => {
    expect(quoteDelivery(config, { pin: NEAR_PIN, subtotalPaise: 76000 })).toEqual({
      kind: 'fee',
      feePaise: 4000,
      distanceKm: 0.7,
      free: false,
    });
    expect(quoteDelivery(config, { pin: MID_PIN, subtotalPaise: 76000 })).toMatchObject({ kind: 'fee', feePaise: 7000 });
  });

  it('refuses a pin beyond the last band', () => {
    expect(quoteDelivery(config, { pin: FAR_PIN, subtotalPaise: 76000 })).toMatchObject({ kind: 'outside', maxKm: 10 });
  });

  it('asks for a pin when the shop has a spot', () => {
    expect(quoteDelivery(config, { subtotalPaise: 76000 })).toEqual({ kind: 'needs_pin' });
    expect(needsDeliveryPin(config)).toBe(true);
  });

  it('makes delivery free above the amount the baker set', () => {
    const shop = { ...config, freeDeliveryAbovePaise: 150000 };
    expect(quoteDelivery(shop, { pin: MID_PIN, subtotalPaise: 149900 })).toMatchObject({ feePaise: 7000, free: false });
    expect(quoteDelivery(shop, { pin: MID_PIN, subtotalPaise: 150000 })).toMatchObject({ feePaise: 0, free: true });
  });

  it('leaves the fee to the baker when their switch is on, still inside the range', () => {
    const shop = { ...config, deliveryFeeByBaker: true };
    expect(deliveryModeFor(shop)).toBe('baker_quote');
    expect(quoteDelivery(shop, { pin: MID_PIN, subtotalPaise: 0 })).toEqual({ kind: 'pending', distanceKm: 4.7 });
    expect(quoteDelivery(shop, { pin: FAR_PIN, subtotalPaise: 0 }).kind).toBe('outside');
  });

  it('treats an older shop with named areas and no spot as "baker confirms the fee"', () => {
    const legacy: ShopConfig = {
      ...config,
      location: undefined,
      deliveryBands: undefined,
      deliveryZones: [{ id: 'zone-1', label: 'All over Kochi', feePaise: 0 }],
    };
    expect(deliveryModeFor(legacy)).toBe('baker_quote');
    expect(needsDeliveryPin(legacy)).toBe(false);
    expect(quoteDelivery(legacy, { subtotalPaise: 50000 })).toEqual({ kind: 'pending' });
  });

  it('is pickup only with no bands, no areas and no switch', () => {
    const pickupOnly = { ...config, deliveryZones: [], deliveryBands: [] };
    expect(deliveryModeFor(pickupOnly)).toBe('none');
    expect(quoteDelivery(pickupOnly, { pin: NEAR_PIN, subtotalPaise: 0 })).toEqual({ kind: 'unavailable' });
  });

  it('sorts bands and knows the furthest', () => {
    const shop = { ...config, deliveryBands: [{ id: 'b', upToKm: 8, feePaise: 9000 }, { id: 'a', upToKm: 2, feePaise: 3000 }] };
    expect(maxDeliveryKm(shop)).toBe(8);
    expect(quoteDelivery(shop, { pin: NEAR_PIN, subtotalPaise: 0 })).toMatchObject({ feePaise: 3000 });
  });
});

describe('order totals and checks', () => {
  it('charges the band fee on the server, whatever the browser sent', () => {
    const totals = recalculateOrderTotals(config, products, lines, 'delivery', { pin: MID_PIN });
    expect(totals).toMatchObject({ deliveryPaise: 7000, deliveryFeePending: false, distanceKm: 4.7 });
    expect(totals.totalPaise).toBe(simple.pricePaise * 2 + 7000);
  });

  it('throws a delivery error for a far pin, and validation turns it into a clear rejection', () => {
    expect(() => recalculateOrderTotals(config, products, lines, 'delivery', { pin: FAR_PIN })).toThrow(DeliveryPriceError);
    const input = {
      customerName: 'Meera',
      whatsapp: '9876543210',
      method: 'delivery' as const,
      address: 'Far away street 1',
      pincode: '400001',
      pin: FAR_PIN,
      fulfilDate: '2026-12-20',
      slotId: config.slots[0].id,
      lines,
    };
    try {
      validateOrderRequest(
        { config, products, settings: { takingOrders: true, chime: true } as never, existingOrders: [], now: new Date() },
        input,
        { enforceDateWindow: false },
      );
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(OrderRejection);
      expect((e as OrderRejection).code).toBe('outside_delivery_area');
      expect((e as OrderRejection).message).toMatch(/delivers within 10 km of Eroor/);
    }
  });

  it('saves the pin, pincode, distance and waiting flag on the order', () => {
    const shop = { ...config, deliveryFeeByBaker: true };
    const totals = recalculateOrderTotals(shop, products, lines, 'delivery', { pin: MID_PIN });
    expect(totals).toMatchObject({ deliveryPaise: 0, deliveryFeePending: true, distanceKm: 4.7 });
    const order = buildSiteOrder({
      id: 'o1',
      shopSlug: 'eroor-demo',
      code: 'ED-TEST',
      accessToken: 't',
      input: {
        customerName: 'Meera',
        whatsapp: '9876543210',
        method: 'delivery',
        address: 'Street 1',
        pincode: NEAR_PINCODE,
        pin: MID_PIN,
        fulfilDate: '2026-12-20',
        slotId: null,
        lines,
      },
      totals,
      now: '2026-12-19T00:00:00.000Z',
      advancePercent: 50,
      pincodeOffKm: 12.3,
    });
    expect(order).toMatchObject({
      deliveryPin: MID_PIN,
      pincode: NEAR_PINCODE,
      distanceKm: 4.7,
      deliveryFeePending: true,
      pincodeOffKm: 12.3,
      deliveryPaise: 0,
    });
  });
});

describe('baker sets the delivery fee', () => {
  const base: Order = {
    id: 'o1',
    shopSlug: 'eroor-demo',
    code: 'ED-1',
    accessToken: 't',
    status: 'new',
    paymentStatus: 'unpaid',
    paidPaise: 0,
    depositPaise: 38000,
    customerName: 'Meera',
    whatsapp: '9876543210',
    method: 'delivery',
    fulfilDate: '2026-12-20',
    slotId: null,
    lines: [],
    subtotalPaise: 76000,
    deliveryPaise: 0,
    totalPaise: 76000,
    source: 'site',
    deliveryFeePending: true,
    createdAt: '',
    statusChangedAt: '',
  };

  it('adds the fee, works out the advance again and clears the waiting flag', () => {
    const next = applyDeliveryFee(base, 9000, { advancePercent: 50 });
    expect(next).toMatchObject({ deliveryPaise: 9000, totalPaise: 85000, depositPaise: 42500 });
    expect(next.deliveryFeePending).toBeUndefined();
  });

  it('refuses once money moved, once confirmed (fee set), for pickup, or a silly fee', () => {
    expect(deliveryFeeBlock({ ...base, paymentStatus: 'deposit_paid', paidPaise: 100 })).toMatch(/payment/);
    expect(deliveryFeeBlock({ ...base, status: 'confirmed', deliveryFeePending: false })).toMatch(/before you confirm/);
    expect(deliveryFeeBlock({ ...base, method: 'pickup' })).toMatch(/pickup/);
    expect(deliveryFeeBlock({ ...base, status: 'cancelled' })).toMatch(/closed/);
    expect(() => applyDeliveryFee(base, -1, {})).toThrow(/between/);
    expect(() => applyDeliveryFee(base, 600_000, {})).toThrow(/between/);
  });

  it('keeps a custom order advance the baker quoted, never above the total', () => {
    const enquiryOrder = { ...base, source: 'enquiry' as const, depositPaise: 50000, subtotalPaise: 40000, totalPaise: 40000 };
    expect(applyDeliveryFee(enquiryOrder, 5000, { advancePercent: 50 }).depositPaise).toBe(45000);
  });
});

describe('the delivery settings form', () => {
  it('starts pickup only with starter bands ready', () => {
    const d = emptyDeliveryArea();
    expect(d.offersDelivery).toBe(false);
    expect(parseDeliveryArea(d)).toEqual({
      area: { location: undefined, deliveryBands: [], deliveryFeeByBaker: false, freeDeliveryAbovePaise: undefined, deliveryZones: [] },
    });
  });

  it('needs the kitchen spot before delivery is on', () => {
    expect(parseDeliveryArea({ ...emptyDeliveryArea(), offersDelivery: true })).toEqual({
      error: 'Mark your kitchen on the map to offer delivery',
    });
  });

  it('turns typed bands into sorted paise bands, with free delivery above', () => {
    const r = parseDeliveryArea({
      ...emptyDeliveryArea(),
      offersDelivery: true,
      location: { lat: 9.96, lng: 76.33 },
      bands: [
        { kmText: '8', feeText: '₹90' },
        { kmText: '3 km', feeText: '40' },
        { kmText: '', feeText: '' },
      ],
      freeAboveText: '1,500',
    });
    expect(r).toEqual({
      area: {
        location: { lat: 9.96, lng: 76.33 },
        deliveryBands: [
          { id: 'band-1', upToKm: 3, feePaise: 4000 },
          { id: 'band-2', upToKm: 8, feePaise: 9000 },
        ],
        deliveryFeeByBaker: false,
        freeDeliveryAbovePaise: 150000,
        deliveryZones: [],
      },
    });
  });

  it('with "I\'ll confirm the fee" keeps only how far', () => {
    const r = parseDeliveryArea({
      ...emptyDeliveryArea(),
      offersDelivery: true,
      location: { lat: 9.96, lng: 76.33 },
      feeByBaker: true,
      maxKmText: '12',
    });
    expect(r).toMatchObject({ area: { deliveryBands: [{ id: 'band-1', upToKm: 12, feePaise: 0 }], deliveryFeeByBaker: true } });
  });

  it('keeps an older shop\'s named areas until the baker marks their spot', () => {
    const legacy: ShopConfig = {
      ...config,
      location: undefined,
      deliveryBands: undefined,
      deliveryZones: [{ id: 'zone-1', label: 'All over Kochi', feePaise: 0 }],
    };
    const draft = deliveryAreaFromShop(legacy);
    expect(draft).toMatchObject({ offersDelivery: true, feeByBaker: true, location: undefined });
    expect(parseDeliveryArea(draft, legacy.deliveryZones)).toMatchObject({
      area: { deliveryZones: legacy.deliveryZones, deliveryFeeByBaker: true },
    });
    // Once they mark the spot, the old areas go.
    expect(parseDeliveryArea({ ...draft, location: { lat: 9.96, lng: 76.26 } }, legacy.deliveryZones)).toMatchObject({
      area: { deliveryZones: [], deliveryFeeByBaker: true },
    });
  });

  it('refuses bad bands in plain words', () => {
    expect(bandsProblem([{ upToKm: 3, feePaise: 100 }, { upToKm: 3, feePaise: 200 }])).toMatch(/same distance/);
    expect(bandsProblem([{ upToKm: 60, feePaise: 100 }])).toMatch(/50 km/);
    expect(withBandIds([{ upToKm: 6, feePaise: 2 }, { upToKm: 1, feePaise: 1 }]).map((b) => b.id + b.upToKm)).toEqual([
      'band-11',
      'band-26',
    ]);
  });
});

describe('pincode check', () => {
  it('knows the middle of Kochi and Mumbai pincodes', () => {
    const fort = pincodeCentroid('682001')!;
    expect(fort.lat).toBeCloseTo(9.97, 1);
    expect(fort.lng).toBeCloseTo(76.24, 1);
    expect(pincodeCentroid('400001')!.lat).toBeCloseTo(18.94, 1);
    expect(pincodeCentroid('199999')).toBeUndefined();
  });

  it('flags a pin far from its pincode, and stays quiet when they agree', () => {
    expect(pincodeOffKm(NEAR_PINCODE, NEAR_PIN)).toBeUndefined();
    const off = pincodeOffKm('400001', NEAR_PIN);
    expect(off).toBeGreaterThan(1000);
    expect(pincodeOffKm(undefined, NEAR_PIN)).toBeUndefined();
    expect(pincodeOffKm('199999', NEAR_PIN)).toBeUndefined();
  });
});
