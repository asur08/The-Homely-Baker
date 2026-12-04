import { generateOrderCode } from '@/lib/order-code';
import { calculateEnquiryTotalPaise, recalculateOrderTotals } from '@/lib/pricing';
import { createDemoShopRepository } from '@/lib/repo/demo-shop';
import {
  createSlugNotifier,
  enquiriesKey,
  generateId,
  ordersKey,
  readStorage,
  settingsKey,
  writeStorage,
} from '@/lib/repo/demo-storage';
import type {
  ConvertEnquiryOverrides,
  CreateEnquiryInput,
  CreateOrderInput,
  OrderRepository,
  SaveQuoteInput,
  ShopRepository,
} from '@/lib/repo/types';
import type {
  Enquiry,
  Order,
  OrderStatus,
  PaymentStatus,
  ShopSettings,
} from '@/lib/types';

export { createDemoShopRepository } from '@/lib/repo/demo-shop';

/** Creates a demo OrderRepository backed by slug-scoped localStorage and BroadcastChannel. */
export function createDemoOrderRepository(
  shopRepo: ShopRepository = createDemoShopRepository(),
): OrderRepository {
  const { notify, subscribe } = createSlugNotifier();

  const readOrders = (slug: string): Order[] => readStorage<Order[]>(ordersKey(slug), []);
  const readEnquiries = (slug: string): Enquiry[] => readStorage<Enquiry[]>(enquiriesKey(slug), []);

  const updateOrder = (
    slug: string,
    orderId: string,
    updater: (order: Order, now: string) => Order,
  ): Order => {
    const orders = readOrders(slug);
    const index = orders.findIndex((o) => o.id === orderId);
    if (index === -1) {
      throw new Error(`Order not found: ${orderId}`);
    }
    const now = new Date().toISOString();
    const updated = updater(orders[index], now);
    const nextOrders = [...orders];
    nextOrders[index] = updated;
    writeStorage(ordersKey(slug), nextOrders);
    notify(slug);
    return updated;
  };

  return {
    async listOrders(slug) {
      return readOrders(slug);
    },

    async getOrderByCode(slug, code) {
      const target = code.trim().toUpperCase();
      if (!target) return null;
      return readOrders(slug).find((o) => o.code.toUpperCase() === target) ?? null;
    },

    async createOrder(slug, input: CreateOrderInput) {
      const config = await shopRepo.getShopBySlug(slug);
      if (!config) {
        throw new Error(`Unknown shop: ${slug}`);
      }
      const settings = await this.getSettings(slug);
      if (!settings.takingOrders) {
        throw new Error(`Shop ${slug} is currently paused and not taking orders`);
      }
      if (input.lines.length === 0) {
        throw new Error('Cannot create an order with an empty tray');
      }

      const products = await shopRepo.listProducts(slug);
      const totals = recalculateOrderTotals(config, products, input.lines, input.method, input.zone);
      const existing = readOrders(slug);
      const code = generateOrderCode(config.orderPrefix, new Set(existing.map((o) => o.code)));
      const now = new Date().toISOString();

      const order: Order = {
        id: generateId(),
        shopSlug: slug,
        code,
        status: 'new',
        paymentStatus: 'unpaid',
        paidPaise: 0,
        depositPaise: 0,
        customerName: input.customerName,
        whatsapp: input.whatsapp,
        instagram: input.instagram,
        note: input.note,
        method: input.method,
        zone: input.zone,
        address: input.address,
        landmark: input.landmark,
        fulfilDate: input.fulfilDate,
        slotId: input.slotId ?? null,
        lines: totals.lines,
        subtotalPaise: totals.subtotalPaise,
        deliveryPaise: totals.deliveryPaise,
        totalPaise: totals.totalPaise,
        source: 'site',
        createdAt: now,
        statusChangedAt: now,
      };

      writeStorage(ordersKey(slug), [order, ...existing]);
      notify(slug);
      return order;
    },

    async updateOrderStatus(slug, orderId, status: OrderStatus) {
      return updateOrder(slug, orderId, (order, now) => ({
        ...order,
        status,
        confirmedAt: status === 'confirmed' && !order.confirmedAt ? now : order.confirmedAt,
        statusChangedAt: now,
      }));
    },

    async updateOrderPayment(slug, orderId, paymentStatus: PaymentStatus, paidPaise: number) {
      if (!Number.isInteger(paidPaise) || paidPaise < 0) {
        throw new Error('Paid amount must be a non-negative integer in paise');
      }
      return updateOrder(slug, orderId, (order) => ({
        ...order,
        paymentStatus,
        paidPaise,
      }));
    },

    async listEnquiries(slug) {
      return readEnquiries(slug);
    },

    async createEnquiry(slug, input: CreateEnquiryInput) {
      const config = await shopRepo.getShopBySlug(slug);
      if (!config) {
        throw new Error(`Unknown shop: ${slug}`);
      }
      const existing = readEnquiries(slug);
      const enquiry: Enquiry = {
        id: generateId(),
        shopSlug: slug,
        status: 'new',
        ...input,
        createdAt: new Date().toISOString(),
      };
      writeStorage(enquiriesKey(slug), [enquiry, ...existing]);
      notify(slug);
      return enquiry;
    },

    async saveQuote(slug, enquiryId, quote: SaveQuoteInput) {
      if (!Number.isInteger(quote.quotePaise) || quote.quotePaise < 0) {
        throw new Error('Quote amount must be a non-negative integer in paise');
      }
      if (
        quote.depositPaise !== undefined &&
        (!Number.isInteger(quote.depositPaise) || quote.depositPaise < 0)
      ) {
        throw new Error('Deposit amount must be a non-negative integer in paise');
      }
      const enquiries = readEnquiries(slug);
      const index = enquiries.findIndex((e) => e.id === enquiryId);
      if (index === -1) {
        throw new Error(`Enquiry not found: ${enquiryId}`);
      }
      if (enquiries[index].status === 'won') {
        throw new Error(`Enquiry ${enquiryId} has already been converted to an order`);
      }
      const updated: Enquiry = {
        ...enquiries[index],
        status: 'quoted',
        quotePaise: quote.quotePaise,
        depositPaise: quote.depositPaise,
        quoteNote: quote.quoteNote,
        quotedAt: new Date().toISOString(),
      };
      const next = [...enquiries];
      next[index] = updated;
      writeStorage(enquiriesKey(slug), next);
      notify(slug);
      return updated;
    },

    async convertEnquiryToOrder(slug, enquiryId, overrides?: ConvertEnquiryOverrides) {
      const config = await shopRepo.getShopBySlug(slug);
      if (!config) {
        throw new Error(`Unknown shop: ${slug}`);
      }
      const enquiries = readEnquiries(slug);
      const enqIndex = enquiries.findIndex((e) => e.id === enquiryId);
      if (enqIndex === -1) {
        throw new Error(`Enquiry not found: ${enquiryId}`);
      }
      const enquiry = enquiries[enqIndex];
      if (enquiry.status === 'won' || enquiry.orderId) {
        throw new Error(`Enquiry ${enquiryId} has already been converted to an order`);
      }
      if (enquiry.quotePaise === undefined) {
        throw new Error(`Enquiry ${enquiryId} must be quoted before converting to an order`);
      }

      const method = overrides?.method ?? enquiry.method;
      const zone = overrides?.zone ?? enquiry.zone;
      const totals = calculateEnquiryTotalPaise(config, enquiry.quotePaise, method, zone);
      const existingOrders = readOrders(slug);
      const code = generateOrderCode(
        config.orderPrefix,
        new Set(existingOrders.map((o) => o.code)),
      );
      const now = new Date().toISOString();

      const order: Order = {
        id: generateId(),
        shopSlug: slug,
        code,
        status: 'confirmed',
        paymentStatus: 'unpaid',
        paidPaise: 0,
        depositPaise: enquiry.depositPaise ?? 0,
        customerName: enquiry.customerName,
        whatsapp: enquiry.whatsapp,
        note: overrides?.note ?? enquiry.notes,
        method,
        zone,
        address: overrides?.address ?? enquiry.address,
        landmark: overrides?.landmark ?? enquiry.landmark,
        fulfilDate: overrides?.fulfilDate ?? enquiry.neededDate,
        slotId: overrides?.slotId ?? null,
        lines: [],
        subtotalPaise: totals.subtotalPaise,
        deliveryPaise: totals.deliveryPaise,
        totalPaise: totals.totalPaise,
        source: 'enquiry',
        createdAt: now,
        confirmedAt: now,
        statusChangedAt: now,
      };

      const nextEnquiries = [...enquiries];
      nextEnquiries[enqIndex] = { ...enquiry, status: 'won', orderId: order.id };
      writeStorage(ordersKey(slug), [order, ...existingOrders]);
      writeStorage(enquiriesKey(slug), nextEnquiries);
      notify(slug);
      return order;
    },

    async getSettings(slug) {
      const stored = readStorage<ShopSettings | null>(settingsKey(slug), null);
      return stored ?? { shopSlug: slug, takingOrders: true };
    },

    async setTakingOrders(slug, takingOrders) {
      const current = await this.getSettings(slug);
      const next: ShopSettings = { ...current, shopSlug: slug, takingOrders };
      writeStorage(settingsKey(slug), next);
      notify(slug);
      return next;
    },

    subscribe,
  };
}
