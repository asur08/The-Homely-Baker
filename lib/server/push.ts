import { formatDayDate, formatInr } from '@/lib/format';
import type { Enquiry, Order, ShopConfig } from '@/lib/types';

/**
 * Phone alerts ("web push") for new orders and cake enquiries, so a baker hears about them even with
 * the kitchen closed. Switched on by three settings: NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY
 * and VAPID_SUBJECT (a mailto: or https: address). With any missing, nothing is sent.
 */
export interface PushSubscriptionRow {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushMessage {
  title: string;
  body: string;
  /** The page a tap on the alert opens. */
  url: string;
}

/** Sends one alert to one phone. Resolves 'gone' when the push service says the phone unsubscribed. */
export type SendPush = (sub: PushSubscriptionRow, message: PushMessage) => Promise<'sent' | 'gone'>;

type Env = Record<string, string | undefined>;

/** The web-push sender, or null when the alert keys are not set. */
export function pushSenderFromEnv(env: Env = process.env): SendPush | null {
  const publicKey = env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = env.VAPID_PRIVATE_KEY?.trim();
  const subject = env.VAPID_SUBJECT?.trim();
  if (!publicKey || !privateKey || !subject) return null;
  return async (sub, message) => {
    const webpush = (await import('web-push')).default;
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(message),
        { vapidDetails: { subject, publicKey, privateKey }, TTL: 60 * 60 * 12, urgency: 'high' },
      );
      return 'sent';
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) return 'gone';
      throw e;
    }
  };
}

const kitchenUrl = (config: ShopConfig, siteUrl: string) => `${siteUrl.replace(/\/+$/, '')}/s/${config.slug}/kitchen`;

export function newOrderPush(config: ShopConfig, order: Order, siteUrl: string): PushMessage {
  return {
    title: `New order ${order.code}`,
    body: `${order.customerName} · ${formatInr(order.totalPaise)} · ${formatDayDate(order.fulfilDate)}`,
    url: kitchenUrl(config, siteUrl),
  };
}

export function newEnquiryPush(config: ShopConfig, enquiry: Enquiry, siteUrl: string): PushMessage {
  return {
    title: 'New cake enquiry',
    body: `${enquiry.customerName} · ${enquiry.occasion} · ${formatDayDate(enquiry.neededDate)}`,
    url: kitchenUrl(config, siteUrl),
  };
}

/** "Order AB-1234: payment reported", for the baker to check in their bank app. */
export function paymentReportPush(config: ShopConfig, order: Order, siteUrl: string): PushMessage {
  const report = order.paymentReport;
  return {
    title: `Order ${order.code}: payment reported`,
    body: report
      ? `${order.customerName} says they paid ${formatInr(report.amountPaise)} · ref ending ${report.reference.slice(-4)}. Check your bank app.`
      : `${order.customerName} says they paid. Check your bank app.`,
    url: kitchenUrl(config, siteUrl),
  };
}

/**
 * Sends the alert to every phone the shop's staff switched alerts on for, and forgets phones that
 * have gone. Never throws: the order is already saved. Returns how many alerts went out.
 */
export async function pushToShop(
  send: SendPush,
  list: () => Promise<PushSubscriptionRow[]>,
  forget: (endpoint: string) => Promise<void>,
  message: PushMessage,
): Promise<number> {
  let sent = 0;
  try {
    for (const sub of await list()) {
      try {
        if ((await send(sub, message)) === 'gone') await forget(sub.endpoint);
        else sent += 1;
      } catch (e) {
        console.error('[push] could not send one alert:', e instanceof Error ? e.message : e);
      }
    }
  } catch (e) {
    console.error('[push] could not list phones:', e instanceof Error ? e.message : e);
  }
  return sent;
}
