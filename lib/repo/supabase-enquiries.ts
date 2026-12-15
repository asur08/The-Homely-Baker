import { buildEnquiryOrder } from '@/lib/build-order';
import { generateAccessToken, generateOrderCode } from '@/lib/order-code';
import { calculateEnquiryTotalPaise } from '@/lib/pricing';
import {
  enquiryFromRow,
  enquiryToRow,
  orderToRow,
  shopFromRow,
  type EnquiryRow,
} from '@/lib/repo/supabase-mappers';
import { postToApi } from '@/lib/repo/supabase-orders';
import { unwrap, type LiveContext } from '@/lib/repo/supabase-shop';
import type { OrderRepository } from '@/lib/repo/types';
import type { Enquiry, Order } from '@/lib/types';
import { newUuid } from '@/lib/uuid';

type EnquiryMethods = Pick<OrderRepository, 'listEnquiries' | 'createEnquiry' | 'saveQuote' | 'convertEnquiryToOrder'>;

/** Retries after the first attempt when a generated order code is already taken. */
const MAX_CODE_RETRIES = 3;

/**
 * Enquiries. Customers create through the API route; staff quote and convert under RLS
 * (0003 lets staff insert orders for their own shop).
 */
export function createEnquiryMethods({ client, lookup, notify }: LiveContext): EnquiryMethods {
  async function readEnquiry(shopId: string, slug: string, enquiryId: string): Promise<Enquiry> {
    const row = unwrap(
      'getEnquiry',
      await client.from('enquiries').select('*').eq('shop_id', shopId).eq('id', enquiryId).maybeSingle(),
    );
    if (!row) throw new Error(`Enquiry not found: ${enquiryId}`);
    return enquiryFromRow(row as EnquiryRow, slug);
  }

  /** Saves a quote. Matches only a not-yet-converted row, so it can't undo a conversion made meanwhile. */
  async function writeEnquiry(shopId: string, slug: string, enquiry: Enquiry): Promise<Enquiry> {
    const { id: _id, ...changes } = enquiryToRow(enquiry);
    void _id;
    const result = await client
      .from('enquiries')
      .update(changes)
      .eq('shop_id', shopId)
      .eq('id', enquiry.id)
      .is('order_id', null)
      .neq('status', 'won')
      .select('*')
      .maybeSingle();
    const saved = unwrap('updateEnquiry', result);
    if (!saved) throw new Error(`Enquiry ${enquiry.id} has already been converted to an order`);
    notify(slug);
    return enquiryFromRow(saved as EnquiryRow, slug);
  }

  /**
   * Converts through convert_enquiry_to_order (0005), which inserts the order and marks the enquiry
   * won in one transaction. Retries with a fresh code when the generated code is already taken.
   */
  async function convertWithFreshCode(enquiryId: string, prefix: string, build: (code: string) => Order) {
    const used = new Set<string>();
    for (let attempt = 0; ; attempt++) {
      const order = build(generateOrderCode(prefix, used));
      const { error } = await client.rpc('convert_enquiry_to_order', { p_enquiry_id: enquiryId, p_order: orderToRow(order) });
      if (!error) return order;
      if (error.message.includes('already_converted')) {
        throw new Error(`Enquiry ${enquiryId} has already been converted to an order`);
      }
      if (error.code !== '23505' || !/code/.test(error.message) || attempt >= MAX_CODE_RETRIES) {
        throw new Error(`convertEnquiryToOrder failed: ${error.message}`);
      }
      used.add(order.code);
    }
  }

  return {
    async listEnquiries(slug) {
      const shopId = await lookup.id(slug);
      const rows = unwrap(
        'listEnquiries',
        await client.from('enquiries').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }),
      );
      return ((rows ?? []) as EnquiryRow[]).map((row) => enquiryFromRow(row, slug));
    },

    async createEnquiry(slug, input) {
      const enquiry = await postToApi<Enquiry>(`/api/shops/${encodeURIComponent(slug)}/enquiries`, input, 'enquiry');
      notify(slug);
      return enquiry;
    },

    async saveQuote(slug, enquiryId, quote) {
      if (!Number.isInteger(quote.quotePaise) || quote.quotePaise < 0) {
        throw new Error('Quote amount must be a non-negative integer in paise');
      }
      if (quote.depositPaise !== undefined && (!Number.isInteger(quote.depositPaise) || quote.depositPaise < 0)) {
        throw new Error('Deposit amount must be a non-negative integer in paise');
      }
      const shopId = await lookup.id(slug);
      const enquiry = await readEnquiry(shopId, slug, enquiryId);
      if (enquiry.status === 'won') {
        throw new Error(`Enquiry ${enquiryId} has already been converted to an order`);
      }
      return writeEnquiry(shopId, slug, {
        ...enquiry,
        status: 'quoted',
        quotePaise: quote.quotePaise,
        depositPaise: quote.depositPaise,
        quoteNote: quote.quoteNote,
        quotedAt: new Date().toISOString(),
      });
    },

    async convertEnquiryToOrder(slug, enquiryId, overrides) {
      const shopId = await lookup.id(slug);
      const shopRow = unwrap(
        'getShop',
        await client.from('shops').select('id, slug, config').eq('id', shopId).maybeSingle(),
      );
      if (!shopRow) throw new Error(`Unknown shop: ${slug}`);
      const config = shopFromRow(shopRow);
      const enquiry = await readEnquiry(shopId, slug, enquiryId);
      if (enquiry.status === 'won' || enquiry.orderId) {
        throw new Error(`Enquiry ${enquiryId} has already been converted to an order`);
      }
      if (enquiry.quotePaise === undefined) {
        throw new Error(`Enquiry ${enquiryId} must be quoted before converting to an order`);
      }
      const totals = calculateEnquiryTotalPaise(
        config,
        enquiry.quotePaise,
        overrides?.method ?? enquiry.method,
        overrides?.zone ?? enquiry.zone,
      );
      const base = {
        id: newUuid(),
        accessToken: generateAccessToken(),
        enquiry,
        overrides,
        totals,
        now: new Date().toISOString(),
      };
      const order = await convertWithFreshCode(enquiryId, config.orderPrefix, (code) =>
        buildEnquiryOrder({ ...base, code }),
      );
      notify(slug);
      return order;
    },
  };
}
