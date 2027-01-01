import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';
import { formatKm, quoteDelivery } from '@/lib/delivery';
import { OrderRejection } from '@/lib/order-validation';
import { EnquiryInputSchema } from '@/lib/schemas';
import { blockedNumber, notLive, parseInput, rejected, unknownShop, type HandlerResult, type ShopBundle } from '@/lib/server/handler-utils';
import { badPhoto, enquiryPhotosOk } from '@/lib/server/photo-check';
import { pincodeOffKm } from '@/lib/server/pincodes';
import type { Enquiry, ShopSettings } from '@/lib/types';

export interface EnquiryDeps {
  getShop(slug: string): Promise<ShopBundle | null>;
  /** True when the shop's FSSAI number is checked and current, so it may sell (see lib/go-live.ts). */
  isShopLive(shopId: string): Promise<boolean>;
  getSettings(shopId: string, slug: string): Promise<ShopSettings>;
  insertEnquiry(shopId: string, enquiry: Enquiry): Promise<void>;
  /** The Supabase project address; photo links must point into its storage. */
  supabaseUrl: string;
  now(): Date;
  /** True when the shop blocked this 10-digit number in its kitchen. Left out: nobody is blocked. */
  isBlockedPhone?(shopId: string, phone: string): Promise<boolean>;
  /** Emails the enquiry to the shop's owners after the reply goes out (see baker-email.ts). Optional; must not throw. */
  emailBakerEnquiry?(shop: ShopBundle, enquiry: Enquiry): void;
  /** Phone alerts to the shop's staff after the reply goes out (see push.ts). Optional; must not throw. */
  pushBakerEnquiry?(shop: ShopBundle, enquiry: Enquiry): void;
}

/** Creates a custom-cake enquiry. Status, quote fields, id and timestamps are set here. */
export async function handleCreateEnquiry(deps: EnquiryDeps, slug: string, body: unknown): Promise<HandlerResult> {
  const parsed = parseInput(EnquiryInputSchema, body);
  if (!parsed.ok) return parsed.result;
  const input = parsed.data;

  const shop = await deps.getShop(slug);
  if (!shop) return unknownShop();
  // Sample storefronts made for outreach never take real orders, whatever else is true of them.
  if (shop.config.demo || !(await deps.isShopLive(shop.id))) return notLive();
  if (await deps.isBlockedPhone?.(shop.id, input.whatsapp)) return blockedNumber();
  if (!enquiryPhotosOk(input.photoUrls, deps.supabaseUrl, shop.id)) return badPhoto();
  const settings = await deps.getSettings(shop.id, slug);
  if (!settings.takingOrders) {
    return rejected(new OrderRejection('paused', 'Sorry, we are not taking orders right now.'));
  }

  const now = deps.now();
  const leadDays = shop.config.customLeadDays;
  const earliest = addDaysToDateString(toIstDateString(now), leadDays);
  if (input.neededDate < earliest) {
    return rejected(
      new OrderRejection(
        'date_unavailable',
        `Custom orders need at least ${leadDays} days' notice. Please pick ${earliest} or later.`,
      ),
    );
  }

  const { pin, pincode, ...rest } = input;
  let distanceKm: number | undefined;
  if (input.method === 'delivery') {
    const quote = quoteDelivery(shop.config, { pin, subtotalPaise: 0 });
    if (quote.kind === 'unavailable') {
      return rejected(new OrderRejection('delivery_unavailable', 'Sorry, this shop offers pickup only.'));
    }
    if (quote.kind === 'needs_pin') {
      return rejected(new OrderRejection('delivery_pin_needed', 'Please mark your delivery address on the map.'));
    }
    if (quote.kind === 'outside') {
      return rejected(
        new OrderRejection(
          'outside_delivery_area',
          `Sorry, ${shop.config.name} delivers within ${formatKm(quote.maxKm)} of ${shop.config.area}, and this address is about ${formatKm(quote.distanceKm)} away. You can pick up instead, or message the baker.`,
        ),
      );
    }
    distanceKm = quote.distanceKm;
  }
  const delivery = input.method === 'delivery';
  const offKm = delivery ? pincodeOffKm(pincode, pin) : undefined;

  const enquiry: Enquiry = {
    ...rest,
    ...(delivery && pin ? { deliveryPin: pin } : {}),
    ...(delivery && pincode ? { pincode } : {}),
    ...(distanceKm !== undefined ? { distanceKm } : {}),
    ...(offKm !== undefined ? { pincodeOffKm: offKm } : {}),
    id: globalThis.crypto.randomUUID(),
    shopSlug: slug,
    status: 'new',
    createdAt: now.toISOString(),
  };
  await deps.insertEnquiry(shop.id, enquiry);
  try {
    deps.emailBakerEnquiry?.(shop, enquiry);
  } catch (emailError) {
    console.error('[baker-email] could not schedule the enquiry email', emailError);
  }
  try {
    deps.pushBakerEnquiry?.(shop, enquiry);
  } catch (pushError) {
    console.error('[push] could not schedule the enquiry alert', pushError);
  }
  return { status: 201, body: { enquiry } };
}
