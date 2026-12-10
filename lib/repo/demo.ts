import { generateAccessToken, generateOrderCode } from '@/lib/order-code';
import { calculateEnquiryTotalPaise, recalculateOrderTotals } from '@/lib/pricing';
import { OrderFeedbackInputSchema, ShopOfferInputSchema } from '@/lib/schemas';
import { createDemoShopRepository } from '@/lib/repo/demo-shop';
import {
  createSlugNotifier,
  enquiriesKey,
  feedbackKey,
  generateId,
  offersKey,
  ordersKey,
  readStorage,
  settingsKey,
  writeStorage,
} from '@/lib/repo/demo-storage';
import type {
  ConvertEnquiryOverrides,
  CreateEnquiryInput,
  CreateOfferInput,
  CreateOrderInput,
  OrderRepository,
  SaveQuoteInput,
  ShopRepository,
  SubmitFeedbackInput,
} from '@/lib/repo/types';
import type {
  Enquiry,
  Order,
  OrderFeedback,
  OrderStatus,
  PaymentStatus,
  ShopOffer,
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

    async getOrderByCode(slug, code, accessToken) {
      const target = code.trim().toUpperCase();
      if (!target) return null;
      const order = readOrders(slug).find((o) => o.code.toUpperCase() === target);
      if (!order) return null;
      if (accessToken === undefined) return order; // staff lookup
      // Legacy orders stored without a token can never match a customer lookup.
      if (!order.accessToken || order.accessToken !== accessToken) return null;
      return order;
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
        accessToken: generateAccessToken(),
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
        accessToken: generateAccessToken(),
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

    async listOffers(slug) {
      const stored = readStorage<ShopOffer[] | null>(offersKey(slug), null);
      if (stored !== null) return stored;
      const shop = await shopRepo.getShopBySlug(slug);
      const now = new Date().toISOString();
      return (shop?.defaultOffers ?? []).map((seed) => ({
        ...seed,
        shopSlug: slug,
        createdAt: now,
      }));
    },

    async upsertOffer(slug, input: CreateOfferInput) {
      const parsed = ShopOfferInputSchema.parse(input);
      const current = await this.listOffers(slug);
      const now = new Date().toISOString();
      const idx = parsed.id ? current.findIndex((o) => o.id === parsed.id) : -1;
      const offer: ShopOffer = {
        ...parsed,
        id: parsed.id ?? generateId(),
        shopSlug: slug,
        createdAt: idx >= 0 ? current[idx].createdAt : now,
      };
      const next =
        idx >= 0 ? current.map((o, i) => (i === idx ? offer : o)) : [offer, ...current];
      writeStorage(offersKey(slug), next);
      notify(slug);
      return offer;
    },

    async toggleOffer(slug, offerId, active) {
      const current = await this.listOffers(slug);
      const idx = current.findIndex((o) => o.id === offerId);
      if (idx === -1) {
        throw new Error(`Offer not found: ${offerId}`);
      }
      const updated: ShopOffer = { ...current[idx], active };
      const next = current.map((o, i) => (i === idx ? updated : o));
      writeStorage(offersKey(slug), next);
      notify(slug);
      return updated;
    },

    async deleteOffer(slug, offerId) {
      const current = await this.listOffers(slug);
      const next = current.filter((o) => o.id !== offerId);
      writeStorage(offersKey(slug), next);
      notify(slug);
    },

    async listFeedback(slug) {
      return readStorage<OrderFeedback[]>(feedbackKey(slug), []);
    },

    async getFeedbackForOrder(slug, orderCode) {
      const target = orderCode.trim().toUpperCase();
      if (!target) return null;
      const items = readStorage<OrderFeedback[]>(feedbackKey(slug), []);
      return items.find((f) => f.orderCode.toUpperCase() === target) ?? null;
    },

    async submitFeedback(slug, input: SubmitFeedbackInput) {
      const parsed = OrderFeedbackInputSchema.parse(input);
      const items = readStorage<OrderFeedback[]>(feedbackKey(slug), []);
      const existingIdx = items.findIndex(
        (f) => f.orderCode.toUpperCase() === parsed.orderCode.toUpperCase(),
      );
      const entry: OrderFeedback = {
        id: existingIdx >= 0 ? items[existingIdx].id : generateId(),
        shopSlug: slug,
        orderId: parsed.orderId,
        orderCode: parsed.orderCode,
        customerName: parsed.customerName,
        rating: parsed.rating,
        tags: parsed.tags,
        comment: parsed.comment,
        googleClicked: existingIdx >= 0 ? items[existingIdx].googleClicked : false,
        createdAt: new Date().toISOString(),
      };
      const next =
        existingIdx >= 0
          ? items.map((item, idx) => (idx === existingIdx ? entry : item))
          : [entry, ...items];
      writeStorage(feedbackKey(slug), next);
      notify(slug);
      return entry;
    },

    async markFeedbackGoogleClicked(slug, feedbackId) {
      const items = readStorage<OrderFeedback[]>(feedbackKey(slug), []);
      const next = items.map((item) =>
        item.id === feedbackId ? { ...item, googleClicked: true } : item,
      );
      writeStorage(feedbackKey(slug), next);
      notify(slug);
    },

    subscribe,
  };
}
