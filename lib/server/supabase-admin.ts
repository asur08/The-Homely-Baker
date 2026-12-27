import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { after } from 'next/server';
import {
  enquiryToRow,
  orderFromRow,
  orderToRow,
  productFromRow,
  shopFromRow,
  type OrderRow,
} from '@/lib/repo/supabase-mappers';
import type { EnquiryDeps } from '@/lib/server/create-enquiry';
import type { OrderDeps } from '@/lib/server/create-order';
import { mapPlaceOrderError, NotConfiguredError } from '@/lib/server/errors';
import { PHOTO_BUCKET } from '@/lib/photos';
import { orderCopySenderFromEnv, sendOrderCopy } from '@/lib/server/order-copy';
import {
  bakerEmailSenderFromEnv,
  emailBaker,
  newEnquiryEmail,
  newOrderEmail,
  paymentReportEmail,
} from '@/lib/server/baker-email';
import { PaymentReportRefused, type PaymentReportDeps } from '@/lib/server/payment-report';
import {
  newEnquiryPush,
  newOrderPush,
  paymentReportPush,
  pushSenderFromEnv,
  pushToShop,
  type PushSubscriptionRow,
} from '@/lib/server/push';
import type { HitRateLimit } from '@/lib/server/rate-limit';
import type { UploadDeps } from '@/lib/server/uploads';
import { SignupConflict, type SignupDeps } from '@/lib/server/signup';

// SERVER ONLY. This is the single place that reads SUPABASE_SERVICE_ROLE_KEY (which bypasses RLS).
// `server-only` makes the build fail if browser code ever imports this file.

/** Refusals report_payment_for_customer raises (migration 0021), shown to the customer as is. */
const REFUSED_REPORT_CODES = [
  'bad_reference',
  'bad_payer_name',
  'order_not_found',
  'not_payable',
  'reports_closed',
  'too_many_reports',
  'reference_used',
] as const;

function fail(what: string, error: { message: string }): never {
  throw new Error(`${what} failed: ${error.message}`);
}

/** The service-role client (bypasses RLS). Server only; throws NotConfiguredError when unset. */

/** The saved phones whose owner is still staff of the shop (security audit, finding 18). */
export function currentStaffPhones(
  phones: (PushSubscriptionRow & { user_id: string })[],
  staffUserIds: string[],
): PushSubscriptionRow[] {
  const current = new Set(staffUserIds);
  return phones.filter((row) => current.has(row.user_id)).map(({ endpoint, p256dh, auth }) => ({ endpoint, p256dh, auth }));
}

export function adminClient(): { db: SupabaseClient; url: string } {
  if (typeof window !== 'undefined') {
    throw new Error('lib/server/supabase-admin must only run on the server');
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new NotConfiguredError('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set');
  }
  const db = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return { db, url };
}

/**
 * Service-role dependencies for the order and enquiry handlers. Reads env vars only when
 * called (never at import), so builds work without them; throws NotConfiguredError if unset.
 */
export function createAdminDeps(): OrderDeps &
  EnquiryDeps &
  PaymentReportDeps &
  SignupDeps &
  Omit<UploadDeps, 'isStaff'> & { hitRateLimit: HitRateLimit; pingDatabase(): Promise<void> } {
  const { db, url } = adminClient();
  const copySender = orderCopySenderFromEnv();
  const emailSender = bakerEmailSenderFromEnv();
  const pushSender = pushSenderFromEnv();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? '';

  /** Confirmed email addresses of the shop's owners (the same people FSSAI reminders go to). */
  async function ownerEmails(shopId: string): Promise<string[]> {
    const { data, error } = await db.from('staff').select('user_id').eq('shop_id', shopId).eq('role', 'owner');
    if (error) fail('listOwners', error);
    const emails: string[] = [];
    for (const { user_id } of (data ?? []) as { user_id: string }[]) {
      const user = await db.auth.admin.getUserById(user_id);
      const email = user.data.user?.email;
      if (email && user.data.user?.email_confirmed_at) emails.push(email);
    }
    return emails;
  }

  /** Phones of people who are staff of the shop now: a removed helper stops getting alerts (finding 18). */
  async function listPhones(shopId: string): Promise<PushSubscriptionRow[]> {
    const [phones, staff] = await Promise.all([
      db.from('push_subscriptions').select('endpoint, p256dh, auth, user_id').eq('shop_id', shopId),
      db.from('staff').select('user_id').eq('shop_id', shopId),
    ]);
    if (phones.error) fail('listPushSubscriptions', phones.error);
    if (staff.error) fail('listStaffForPush', staff.error);
    return currentStaffPhones(
      (phones.data ?? []) as (PushSubscriptionRow & { user_id: string })[],
      ((staff.data ?? []) as { user_id: string }[]).map((row) => row.user_id),
    );
  }
  async function forgetPhone(endpoint: string): Promise<void> {
    const { error } = await db.from('push_subscriptions').delete().eq('endpoint', endpoint);
    if (error) fail('deletePushSubscription', error);
  }

  return {
    async getShop(slug) {
      const shop = await db.from('shops').select('id, slug, plan, config').eq('slug', slug).eq('active', true).maybeSingle();
      if (shop.error) fail('getShop', shop.error);
      if (!shop.data) return null;
      const products = await db
        .from('products')
        .select('product_id, details')
        .eq('shop_id', shop.data.id)
        .eq('active', true)
        .order('sort');
      if (products.error) fail('listProducts', products.error);
      return {
        id: shop.data.id as string,
        config: shopFromRow(shop.data),
        products: products.data.map(productFromRow),
      };
    },

    async isShopLive(shopId) {
      // One rule for "may this shop sell?": the database's is_fssai_verified (0015), the same one
      // the directory's tick uses (approved, valid-till not passed in India). Fails closed.
      const { data, error } = await db.rpc('is_fssai_verified', { p_shop_id: shopId });
      if (error) fail('isShopLive', error);
      return data === true;
    },

    async getSettings(shopId, slug) {
      const { data, error } = await db
        .from('shop_settings')
        .select('taking_orders, chime')
        .eq('shop_id', shopId)
        .maybeSingle();
      if (error) fail('getSettings', error);
      // A shop without a settings row takes orders, matching the column default and demo mode.
      if (!data) return { shopSlug: slug, takingOrders: true };
      return { shopSlug: slug, takingOrders: data.taking_orders, chime: data.chime };
    },

    async listOrdersForDate(shopId, slug, date) {
      const { data, error } = await db.from('orders').select('*').eq('shop_id', shopId).eq('fulfil_date', date);
      if (error) fail('listOrdersForDate', error);
      return (data as OrderRow[]).map((row) => orderFromRow(row, slug));
    },

    async listSoldOut(shopId, day) {
      const { data, error } = await db.from('sold_out').select('product_ids').eq('shop_id', shopId).eq('day', day).maybeSingle();
      if (error) fail('listSoldOut', error);
      return (data?.product_ids as string[] | undefined) ?? [];
    },

    async isBlockedPhone(shopId, phone) {
      const { data, error } = await db
        .from('blocked_customers')
        .select('phone')
        .eq('shop_id', shopId)
        .eq('phone', phone)
        .maybeSingle();
      // A database slip (for example migration 0015 not run yet) must never lose a real order.
      if (error) {
        console.error('[blocked] check failed, letting the order through', error.message);
        return false;
      }
      return data !== null;
    },

    async placeOrder(shopId, order, slotCapacity, dailyLimits = {}) {
      const { error } = await db.rpc('place_order', {
        p_shop_id: shopId,
        p_order: orderToRow(order),
        p_slot_capacity: slotCapacity,
        p_daily_limits: dailyLimits,
      });
      if (error) throw mapPlaceOrderError(error);
    },

    async insertEnquiry(shopId, enquiry) {
      const { error } = await db.from('enquiries').insert({ ...enquiryToRow(enquiry), shop_id: shopId });
      if (error) fail('insertEnquiry', error);
    },

    async reportPayment(slug, code, token, reference, payerName) {
      const { data, error } = await db.rpc('report_payment_for_customer', {
        p_slug: slug,
        p_code: code,
        p_token: token,
        p_reference: reference,
        p_payer_name: payerName ?? null,
      });
      if (error) {
        // Two reports of one reference at the same moment: the unique index stops the second.
        if (error.code === '23505') throw new PaymentReportRefused('reference_used');
        const refused = REFUSED_REPORT_CODES.find((code) => error.message.includes(code));
        if (refused) throw new PaymentReportRefused(refused);
        fail('reportPayment', error);
      }
      return orderFromRow(data as OrderRow, slug);
    },

    async isSlugTaken(slug) {
      const { data, error } = await db.from('shops').select('id').eq('slug', slug).maybeSingle();
      if (error) fail('isSlugTaken', error);
      return data !== null;
    },

    async createShop(userId, built) {
      const { data, error } = await db.rpc('create_shop_for_owner', {
        p_user_id: userId,
        p_slug: built.config.slug,
        p_config: built.config,
        p_copy: built.copy,
        p_products: built.products.map((p) => ({ product_id: p.id, details: p, active: p.active, sort: p.sort })),
      });
      if (error) {
        if (error.message.includes('slug_taken')) throw new SignupConflict('slug_taken');
        if (error.message.includes('already_has_shop')) throw new SignupConflict('already_has_shop');
        if (error.message.includes('name_taken')) throw new SignupConflict('name_taken');
        fail('createShop', error);
      }
      return { shopId: data as string };
    },

    async hitRateLimit(key, limit, windowSeconds) {
      const { data, error } = await db.rpc('hit_rate_limit', {
        p_key: key,
        p_limit: limit,
        p_window_seconds: windowSeconds,
      });
      if (error) fail('hitRateLimit', error);
      return data === true;
    },

    async createSignedUpload(path) {
      const { data, error } = await db.storage.from(PHOTO_BUCKET).createSignedUploadUrl(path);
      if (error) fail('createSignedUpload', error);
      return { uploadUrl: data.signedUrl };
    },

    async pingDatabase() {
      const { error } = await db.from('shops').select('id').limit(1).abortSignal(AbortSignal.timeout(5000));
      if (error) fail('pingDatabase', error);
    },

    // Runs after the customer already has their answer, so a slow message service never slows checkout.
    sendOrderCopy: copySender
      ? (shop, order) => after(() => sendOrderCopy(copySender, shop.config, order, shop.products, siteUrl))
      : undefined,

    // Same idea for email: after the reply, so checkout never waits on the email service.
    emailBakerOrder: emailSender
      ? (shop, order) =>
          after(() =>
            emailBaker(emailSender, () => ownerEmails(shop.id), newOrderEmail(shop.config, order, shop.products, siteUrl), order.code),
          )
      : undefined,
    emailBakerEnquiry: emailSender
      ? (shop, enquiry) =>
          after(() =>
            emailBaker(emailSender, () => ownerEmails(shop.id), newEnquiryEmail(shop.config, enquiry, siteUrl), `enquiry ${enquiry.id}`),
          )
      : undefined,

    emailBakerPaymentReport: emailSender
      ? (shop, order) =>
          after(() =>
            emailBaker(emailSender, () => ownerEmails(shop.id), paymentReportEmail(shop.config, order, siteUrl), `payment report ${order.code}`),
          )
      : undefined,

    pushBakerOrder: pushSender
      ? (shop, order) =>
          after(() => pushToShop(pushSender, () => listPhones(shop.id), forgetPhone, newOrderPush(shop.config, order, siteUrl)))
      : undefined,
    pushBakerPaymentReport: pushSender
      ? (shop, order) =>
          after(() => pushToShop(pushSender, () => listPhones(shop.id), forgetPhone, paymentReportPush(shop.config, order, siteUrl)))
      : undefined,
    pushBakerEnquiry: pushSender
      ? (shop, enquiry) =>
          after(() => pushToShop(pushSender, () => listPhones(shop.id), forgetPhone, newEnquiryPush(shop.config, enquiry, siteUrl)))
      : undefined,

    supabaseUrl: url,

    now: () => new Date(),
  };
}
