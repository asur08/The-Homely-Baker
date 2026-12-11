import { toWhatsAppNumber } from '@/lib/phone';
import type { Order, Product, ShopConfig } from '@/lib/types';
import { buildOrderMessage } from '@/lib/whatsapp';

/**
 * A copy of every new order, sent straight to the baker's phone by our server, so an order is never
 * lost even if the kitchen screen is closed or our site has trouble later. Which service sends it is
 * chosen by env vars (see .env.example and docs/reliability.md); with none set, nothing is sent.
 */
export interface OrderCopyMessage {
  /** The baker's number with country code, digits only (e.g. 919847012345). */
  to: string;
  /** The full order summary, several lines. */
  text: string;
  shopSlug: string;
  orderCode: string;
}

export type SendOrderCopy = (message: OrderCopyMessage) => Promise<void>;

type Env = Record<string, string | undefined>;
type FetchFn = typeof fetch;

/** WhatsApp template parameters can't hold line breaks or long runs of spaces, and max out at 1024 characters. */
export function flattenForTemplate(text: string, max = 1000): string {
  const flat = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' | ')
    .replace(/\s{2,}/g, ' ');
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

/** The message the baker gets: the order summary plus a link to their kitchen screen. */
export function orderCopyText(config: ShopConfig, order: Order, products: Product[], siteUrl: string): string {
  const origin = siteUrl.replace(/\/+$/, '');
  const body = buildOrderMessage(config, order, products, origin, `New order ${order.code} for ${config.name}`);
  return origin ? `${body}\nKitchen: ${origin}/s/${config.slug}/kitchen` : body;
}

async function expectOk(response: Response, service: string): Promise<void> {
  if (response.ok) return;
  const detail = await response.text().catch(() => '');
  throw new Error(`${service} answered ${response.status}: ${detail.slice(0, 200)}`);
}

/** Meta's WhatsApp Cloud API, using an approved "utility" template with one body parameter. */
function whatsappCloudSender(env: Env, fetchFn: FetchFn): SendOrderCopy | null {
  const token = env.WHATSAPP_CLOUD_TOKEN?.trim();
  const phoneId = env.WHATSAPP_CLOUD_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneId) return null;
  const template = env.WHATSAPP_CLOUD_TEMPLATE?.trim() || 'new_order_copy';
  const language = env.WHATSAPP_CLOUD_TEMPLATE_LANG?.trim() || 'en';
  const version = env.WHATSAPP_CLOUD_API_VERSION?.trim() || 'v27.0';
  return async ({ to, text }) => {
    const response = await fetchFn(`https://graph.facebook.com/${version}/${encodeURIComponent(phoneId)}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: template,
          language: { code: language },
          components: [{ type: 'body', parameters: [{ type: 'text', text: flattenForTemplate(text) }] }],
        },
      }),
      signal: AbortSignal.timeout(8000),
    });
    await expectOk(response, 'WhatsApp');
  };
}

/** Any service that takes a JSON POST (an SMS gateway, Zapier, Make…). Sends `{ to, text, shopSlug, orderCode }`. */
function webhookSender(env: Env, fetchFn: FetchFn): SendOrderCopy | null {
  const url = env.ORDER_COPY_WEBHOOK_URL?.trim();
  if (!url?.startsWith('https://')) return null;
  const secret = env.ORDER_COPY_WEBHOOK_SECRET?.trim();
  return async (message) => {
    const response = await fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(secret ? { Authorization: `Bearer ${secret}` } : {}) },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(8000),
    });
    await expectOk(response, 'Order copy webhook');
  };
}

/**
 * The sender picked by ORDER_COPY_PROVIDER: `whatsapp_cloud`, `webhook`, or `off` (the default).
 * Returns null when it is off or its settings are missing, so nothing is sent.
 */
export function orderCopySenderFromEnv(env: Env = process.env, fetchFn: FetchFn = fetch): SendOrderCopy | null {
  const provider = env.ORDER_COPY_PROVIDER?.trim().toLowerCase();
  if (provider === 'whatsapp_cloud') return whatsappCloudSender(env, fetchFn);
  if (provider === 'webhook') return webhookSender(env, fetchFn);
  return null;
}

/**
 * Builds and sends the copy for one order. Never throws: a failed copy is logged and must never
 * undo or delay the order, which is already saved. Returns whether it was sent.
 */
export async function sendOrderCopy(
  send: SendOrderCopy,
  config: ShopConfig,
  order: Order,
  products: Product[],
  siteUrl = '',
): Promise<boolean> {
  try {
    const to = toWhatsAppNumber(config.whatsapp);
    if (!/^\d{10,15}$/.test(to)) throw new Error('the shop has no usable WhatsApp number');
    await send({ to, text: orderCopyText(config, order, products, siteUrl), shopSlug: config.slug, orderCode: order.code });
    return true;
  } catch (e) {
    console.error(`[order-copy] could not send ${order.code} for ${config.slug}:`, e instanceof Error ? e.message : e);
    return false;
  }
}
