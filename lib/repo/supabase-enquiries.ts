import {
  assertValidQuote,
  prepareConvertedEnquiryOrder,
  prepareEnquiryQuote,
} from '@/lib/order-validation';
import { generateAccessToken, generateOrderCode } from '@/lib/order-code';
import {
  enquiryFromRow,
  enquiryToRow,
  orderToRow,
  shopFromRow,
  type EnquiryRow,
} from '@/lib/repo/supabase-mappers';
import { postToApi } from '@/lib/repo/supabase-orders';
import { unwrap, unwrapAll, type LiveContext } from '@/lib/repo/supabase-shop';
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

  async function writeEnquiry(shopId: string, slug: string, enquiry: Enquiry): Promise<Enquiry> {
    const { id: _id, ...changes } = enquiryToRow(enquiry);
    void _id;
    const saved = unwrap(
      'updateEnquiry',
      await client
        .from('enquiries')
        .update(changes)
        .eq('shop_id', shopId)
        .eq('id', enquiry.id)
        .neq('status', 'won')
        .is('order_id', null)
        .select('*')
        .maybeSingle(),
    );
    if (!saved) {
      throw new Error(`Enquiry ${enquiry.id} has already been converted to an order`);
    }
    notify(slug);
    return enquiryFromRow(saved as EnquiryRow, slug);
  }

  /**
   * Converts in one database step (convert_enquiry_to_order locks the enquiry, inserts the order
   * and marks the enquiry won), retrying with a fresh code on a code clash.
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
      const rows = await unwrapAll('listEnquiries', (from, to) =>
        client
          .from('enquiries')
          .select('*')
          .eq('shop_id', shopId)
          .order('created_at', { ascending: false })
          .order('id')
          .range(from, to),
      );
      return (rows as EnquiryRow[]).map((row) => enquiryFromRow(row, slug));
    },

    async createEnquiry(slug, input) {
      const enquiry = await postToApi<Enquiry>(`/api/shops/${encodeURIComponent(slug)}/enquiries`, input, 'enquiry');
      notify(slug);
      return enquiry;
    },

    async saveQuote(slug, enquiryId, quote) {
      assertValidQuote(quote);
      const shopId = await lookup.id(slug);
      const enquiry = await readEnquiry(shopId, slug, enquiryId);
      return writeEnquiry(shopId, slug, prepareEnquiryQuote(enquiry, quote));
    },

    async convertEnquiryToOrder(slug, enquiryId, overrides) {
      const shopId = await lookup.id(slug);
      const shopRow = unwrap(
        'getShop',
        await client.from('shops').select('id, slug, plan, config').eq('id', shopId).maybeSingle(),
      );
      if (!shopRow) throw new Error(`Unknown shop: ${slug}`);
      const config = shopFromRow(shopRow);
      const enquiry = await readEnquiry(shopId, slug, enquiryId);
      const orderId = newUuid();
      const accessToken = generateAccessToken();
      const now = new Date().toISOString();
      const order = await convertWithFreshCode(enquiryId, config.orderPrefix, (code) =>
        prepareConvertedEnquiryOrder({ config, enquiry, overrides, orderId, code, accessToken, now }),
      );
      notify(slug);
      return order;
    },
  };
}
