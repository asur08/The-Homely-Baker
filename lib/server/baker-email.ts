import { formatDayDate, formatInr } from '@/lib/format';
import { groupUpiReference } from '@/lib/payment-report';
import { orderCopyText } from '@/lib/server/order-copy';
import type { Enquiry, Order, Product, ShopConfig } from '@/lib/types';

/**
 * An email to the baker for every new order and cake enquiry, so they hear about it even when
 * their kitchen screen is closed. Sent with Resend (resend.com) when RESEND_API_KEY and a sender
 * address (BAKER_EMAIL_FROM, or FSSAI_REMINDER_FROM) are set; with either missing, nothing is sent.
 */
export interface BakerEmail {
  subject: string;
  text: string;
}

export type SendBakerEmail = (to: string[], email: BakerEmail) => Promise<void>;

type Env = Record<string, string | undefined>;

/** The Resend sender, or null when email is not set up. */
export function bakerEmailSenderFromEnv(env: Env = process.env, fetchFn: typeof fetch = fetch): SendBakerEmail | null {
  const key = env.RESEND_API_KEY?.trim();
  const from = env.BAKER_EMAIL_FROM?.trim() || env.FSSAI_REMINDER_FROM?.trim();
  if (!key || !from) return null;
  return async (to, { subject, text }) => {
    const response = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Resend answered ${response.status}: ${detail.slice(0, 200)}`);
    }
  };
}

const kitchenLink = (config: ShopConfig, siteUrl: string): string => {
  const origin = siteUrl.replace(/\/+$/, '');
  return origin ? `${origin}/s/${config.slug}/kitchen` : 'your kitchen page';
};

/** "New order AB-1234 · ₹650 · Sat 27 Dec" with the full order underneath. */
export function newOrderEmail(config: ShopConfig, order: Order, products: Product[], siteUrl: string): BakerEmail {
  return {
    subject: `New order ${order.code} · ${formatInr(order.totalPaise)} · ${formatDayDate(order.fulfilDate)}`,
    text: [
      orderCopyText(config, order, products, siteUrl),
      '',
      'Confirm it on your kitchen board, then send the customer the UPI link from there.',
    ].join('\n'),
  };
}

/** "New cake enquiry from Priya for Sat 27 Dec" with what they asked for. */
export function newEnquiryEmail(config: ShopConfig, enquiry: Enquiry, siteUrl: string): BakerEmail {
  const fulfil =
    enquiry.method === 'delivery'
      ? `Delivery${enquiry.zone ? ` to ${enquiry.zone}` : ''}${enquiry.address ? `, ${enquiry.address}` : ''}`
      : 'Pickup';
  return {
    subject: `New cake enquiry from ${enquiry.customerName} for ${formatDayDate(enquiry.neededDate)}`,
    text: [
      `New custom cake enquiry for ${config.name}`,
      `Name: ${enquiry.customerName} (${enquiry.whatsapp})`,
      `Needed on: ${formatDayDate(enquiry.neededDate)}`,
      `Occasion: ${enquiry.occasion}`,
      `Size: ${enquiry.weightKg} kg${enquiry.servings ? ` · about ${enquiry.servings} people` : ''}${enquiry.quantity ? ` · ${enquiry.quantity} pieces` : ''}`,
      `Flavour: ${enquiry.flavour}${enquiry.eggless ? ' · eggless' : ''}`,
      ...(enquiry.budget ? [`Budget: ${enquiry.budget}`] : []),
      `How: ${fulfil}`,
      ...(enquiry.notes ? [`Notes: ${enquiry.notes}`] : []),
      ...(enquiry.photoUrls.length > 0 ? [`Reference photos: ${enquiry.photoUrls.length} (see the kitchen)`] : []),
      '',
      `Send a quote from your kitchen: ${kitchenLink(config, siteUrl)}`,
    ].join('\n'),
  };
}

/** "Order AB-1234: customer says they paid ₹500" with what to check in the bank app. */
export function paymentReportEmail(config: ShopConfig, order: Order, siteUrl: string): BakerEmail {
  const report = order.paymentReport;
  const amount = report ? formatInr(report.amountPaise) : 'their payment';
  const step = report?.stage === 'deposit' ? 'advance' : report?.stage === 'balance' ? 'balance' : 'full amount';
  return {
    subject: `Order ${order.code}: customer says they paid ${amount}`,
    text: [
      `${order.customerName} says they paid the ${step} for order ${order.code} by UPI.`,
      ...(report
        ? [
            `Amount: ${amount}`,
            `UPI reference: ${groupUpiReference(report.reference)}`,
            ...(report.payerName ? [`Paid from: ${report.payerName}`] : []),
          ]
        : []),
      '',
      'This is only what the customer typed. Look for the payment in your bank or UPI app (search the last 4 digits),',
      `then tap "Found it" or "Can't find it" on the order in your kitchen: ${kitchenLink(config, siteUrl)}`,
      'Hand over the order only after the money shows in your bank app.',
    ].join('\n'),
  };
}

/**
 * Sends one email to the shop's owners. Never throws: the order or enquiry is already saved, and a
 * failed email is only logged. Returns whether it was sent.
 */
export async function emailBaker(
  send: SendBakerEmail,
  ownerEmails: () => Promise<string[]>,
  email: BakerEmail,
  label: string,
): Promise<boolean> {
  try {
    const to = await ownerEmails();
    if (to.length === 0) throw new Error('the shop has no owner with a confirmed email');
    await send(to, email);
    return true;
  } catch (e) {
    console.error(`[baker-email] could not send ${label}:`, e instanceof Error ? e.message : e);
    return false;
  }
}
