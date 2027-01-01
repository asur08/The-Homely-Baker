import { rankBestsellers } from '@/lib/bestsellers';
import { buildSiteOrder } from '@/lib/build-order';
import { applyDeliveryFee } from '@/lib/delivery-fee';
import { quoteDelivery } from '@/lib/delivery';
import { generateAccessToken, generateOrderCode } from '@/lib/order-code';
import {
  assertOrderStatusTransition,
  prepareConvertedEnquiryOrder,
  prepareEnquiryQuote,
  validateOrderRequest,
} from '@/lib/order-validation';
import { countBookedBySlot } from '@/lib/slots';
import {
  isValidUpiReference,
  MAX_PAYER_NAME,
  nextPaymentFor,
  normalizeUpiReference,
  paymentAfterFound,
  REPORT_ERROR_MESSAGES,
  reportBlockFor,
} from '@/lib/payment-report';
import { assertPaidPaise, assertPaidWithinTotal } from '@/lib/repo/payment-checks';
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
  ReportPaymentInput,
  SaveQuoteInput,
  ShopRepository,
  SubmitFeedbackInput,
} from '@/lib/repo/types';
import type {
  Enquiry,
  Order,
  OrderFeedback,
  OrderStatus,
  PaymentReport,
  PaymentStatus,
  ShopOffer,
  ShopSettings,
} from '@/lib/types';

export { createDemoShopRepository } from '@/lib/repo/demo-shop';

/** References the baker found, kept so one payment can't be reported on a second order. */
const foundRefsKey = (slug: string) => `${ordersKey(slug)}:found-payment-refs`;

/** The order's waiting report with this id, as the database's open_payment_report checks it. */
function openReport(order: Order, reportId: string): PaymentReport {
  const report = order.paymentReport;
  if (!report || report.state !== 'waiting' || report.id !== reportId) {
    throw new Error('This payment report changed. The board has the latest one.');
  }
  return report;
}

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

    async getAvailability(slug, date) {
      // Demo mode keeps no sold-out lists (see DemoShopRepository.listSoldOut).
      return { bookedBySlot: countBookedBySlot(readOrders(slug), date), soldOutProductIds: [] };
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
      const [settings, products] = await Promise.all([
        this.getSettings(slug),
        shopRepo.listProducts(slug),
      ]);
      const existing = readOrders(slug);
      const totals = validateOrderRequest(
        { config, products, settings, existingOrders: existing, now: new Date() },
        input,
        { enforceDateWindow: false, requireSlot: input.slotId !== null },
      );
      const code = generateOrderCode(config.orderPrefix, new Set(existing.map((o) => o.code)));
      const now = new Date().toISOString();

      const order = buildSiteOrder({
        id: generateId(),
        shopSlug: slug,
        code,
        accessToken: generateAccessToken(),
        input,
        totals,
        now,
        policyText: config.policies?.cancellation,
        advancePercent: config.advancePercent,
      });

      writeStorage(ordersKey(slug), [order, ...existing]);
      notify(slug);
      return order;
    },

    async updateOrderStatus(slug, orderId, status: OrderStatus) {
      return updateOrder(slug, orderId, (order, now) => {
        assertOrderStatusTransition(order.status, status);
        if (order.deliveryFeePending && status !== 'new' && status !== 'cancelled') {
          throw new Error('Set the delivery fee before you confirm this order.');
        }
        return {
          ...order,
          status,
          confirmedAt: status === 'confirmed' && !order.confirmedAt ? now : order.confirmedAt,
          statusChangedAt: now,
        };
      });
    },

    async setOrderDeliveryFee(slug, orderId, deliveryPaise: number) {
      const config = await shopRepo.getShopBySlug(slug);
      if (!config) throw new Error(`Unknown shop: ${slug}`);
      return updateOrder(slug, orderId, (order) => applyDeliveryFee(order, deliveryPaise, config));
    },

    async updateOrderPayment(slug, orderId, paymentStatus: PaymentStatus, paidPaise: number) {
      assertPaidPaise(paidPaise);
      return updateOrder(slug, orderId, (order) => {
        assertPaidWithinTotal(paidPaise, order.totalPaise);
        return { ...order, paymentStatus, paidPaise };
      });
    },

    async reportPayment(slug, code, accessToken, input: ReportPaymentInput) {
      const order = await this.getOrderByCode(slug, code, accessToken);
      if (!order || !accessToken) throw new Error(REPORT_ERROR_MESSAGES.order_not_found);
      const reference = normalizeUpiReference(input.reference);
      if (!isValidUpiReference(reference)) throw new Error(REPORT_ERROR_MESSAGES.bad_reference);
      const payerName = input.payerName?.trim() || undefined;
      if (payerName && payerName.length > MAX_PAYER_NAME) throw new Error(REPORT_ERROR_MESSAGES.bad_payer_name);
      const block = reportBlockFor(order);
      if (block) throw new Error(REPORT_ERROR_MESSAGES[block]);
      const usedElsewhere =
        readStorage<string[]>(foundRefsKey(slug), []).includes(reference) ||
        readOrders(slug).some(
          (o) => o.id !== order.id && o.paymentReport?.state === 'waiting' && o.paymentReport.reference === reference,
        );
      if (usedElsewhere) throw new Error(REPORT_ERROR_MESSAGES.reference_used);
      const { stage, amountPaise } = nextPaymentFor(order);
      return updateOrder(slug, order.id, (current, now) => ({
        ...current,
        paymentReport: {
          id: generateId(),
          stage,
          amountPaise,
          reference,
          ...(payerName ? { payerName } : {}),
          state: 'waiting',
          reportedAt: now,
        },
        paymentReportCount: (current.paymentReportCount ?? 0) + 1,
      }));
    },

    async confirmPaymentReport(slug, orderId, reportId) {
      return updateOrder(slug, orderId, (order) => {
        const report = openReport(order, reportId);
        writeStorage(foundRefsKey(slug), [...readStorage<string[]>(foundRefsKey(slug), []), report.reference]);
        const { paymentReport: _done, ...rest } = order;
        void _done;
        return { ...rest, ...paymentAfterFound(order, report.stage) };
      });
    },

    async dismissPaymentReport(slug, orderId, reportId) {
      return updateOrder(slug, orderId, (order) => {
        const report = openReport(order, reportId);
        return {
          ...order,
          paymentReport: { ...report, state: 'not_found' },
          paymentReportMisses: (order.paymentReportMisses ?? 0) + 1,
        };
      });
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
      const { pin, pincode, ...rest } = input;
      const delivery = input.method === 'delivery';
      const quote = delivery ? quoteDelivery(config, { pin, subtotalPaise: 0 }) : undefined;
      if (quote?.kind === 'outside') throw new Error('This address is outside the delivery area.');
      const distanceKm = quote && 'distanceKm' in quote ? quote.distanceKm : undefined;
      const enquiry: Enquiry = {
        id: generateId(),
        shopSlug: slug,
        status: 'new',
        ...rest,
        ...(delivery && pin ? { deliveryPin: pin } : {}),
        ...(delivery && pincode ? { pincode } : {}),
        ...(distanceKm !== undefined ? { distanceKm } : {}),
        createdAt: new Date().toISOString(),
      };
      writeStorage(enquiriesKey(slug), [enquiry, ...existing]);
      notify(slug);
      return enquiry;
    },

    async saveQuote(slug, enquiryId, quote: SaveQuoteInput) {
      const enquiries = readEnquiries(slug);
      const index = enquiries.findIndex((e) => e.id === enquiryId);
      if (index === -1) {
        throw new Error(`Enquiry not found: ${enquiryId}`);
      }
      const updated = prepareEnquiryQuote(enquiries[index], quote);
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
      const existingOrders = readOrders(slug);
      const code = generateOrderCode(
        config.orderPrefix,
        new Set(existingOrders.map((o) => o.code)),
      );
      const order = prepareConvertedEnquiryOrder({
        config,
        enquiry: { ...enquiry, shopSlug: slug },
        overrides,
        orderId: generateId(),
        code,
        accessToken: generateAccessToken(),
      });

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

    async listBestsellers(slug) {
      return rankBestsellers(readOrders(slug), new Date());
    },

    subscribe,
  };
}
