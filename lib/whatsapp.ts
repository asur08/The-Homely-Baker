import { formatInr } from '@/lib/format';
import { orderStatusPath } from '@/lib/order-links';
import { toWhatsAppNumber } from '@/lib/phone';
import { calculateEnquiryTotalPaise } from '@/lib/pricing';
import type { BoxDefinition, Enquiry, Order, Product, ShopConfig, TrayLine } from '@/lib/types';
import { itemName } from '@/lib/tray-format';

function normalizeWhatsAppPhone(phone: string): string {
  return toWhatsAppNumber(phone);
}

function buildWaUrl(phone: string, text: string): string {
  return `https://wa.me/${normalizeWhatsAppPhone(phone)}?text=${encodeURIComponent(text)}`;
}

/** `Track & pay: <origin>/s/<slug>/order/<code>?k=<token>`: the customer's only way back to their order. */
function trackAndPayLine(shopSlug: string, order: Pick<Order, 'code' | 'accessToken'>, origin: string): string {
  return `Track & pay: ${origin}${orderStatusPath(shopSlug, order)}`;
}

/** Uploaded photos (live mode) are real links; demo-mode photos only live on this phone. */
const isPhotoLink = (value: string) => value.startsWith('https://');

const photoMention = (value: string) =>
  isPhotoLink(value) ? `Reference photo: ${value}` : "Reference photo: I'll share it in this chat";

function formatOptionChoices(product: Product | undefined, choices: Record<string, string | boolean>): string {
  const parts: string[] = [];
  for (const group of product?.options ?? []) {
    const val = choices[group.id];
    if (val === undefined || val === false || val === '') continue;
    if (group.type === 'single' && typeof val === 'string') {
      const choice = group.choices.find((c) => c.id === val);
      parts.push(choice ? choice.label : val);
    } else if (group.type === 'toggle' && val === true) {
      parts.push(group.label);
    } else if (group.type === 'text' && typeof val === 'string') {
      parts.push(`"${val}"`);
    } else if (group.type === 'photo' && typeof val === 'string') {
      parts.push(photoMention(val));
    }
  }
  return parts.join(', ');
}

function formatOrderLine(
  line: TrayLine,
  productMap: Map<string, Product>,
  boxMap: Map<string, BoxDefinition>,
): string {
  if (line.type === 'simple') {
    const name = itemName(line.productId, line.name, productMap);
    return `• ${line.qty}x ${name} — ${formatInr(line.pricePaise)}`;
  }
  if (line.type === 'options') {
    const product = productMap.get(line.productId);
    const name = itemName(line.productId, line.name, productMap);
    const summary = formatOptionChoices(product, line.choices);
    const suffix = summary ? ` (${summary})` : '';
    return `• ${line.qty}x ${name}${suffix} — ${formatInr(line.pricePaise)}`;
  }
  const boxName = line.name ?? boxMap.get(line.boxId)?.name ?? line.boxId;
  const itemsText = line.items
    .map((item) => `${item.qty}x ${itemName(item.productId, item.name, productMap)}`)
    .join(', ');
  return `• ${boxName} (${line.size} pcs: ${itemsText}) — ${formatInr(line.pricePaise)}`;
}

function formatFulfilmentMethod(
  config: ShopConfig,
  method: Order['method'],
  zoneId?: string,
  address?: string,
  landmark?: string,
): string {
  if (method !== 'delivery') {
    return `Pick up (${config.area})`;
  }
  const zoneLabel = zoneId
    ? (config.deliveryZones.find((z) => z.id === zoneId)?.label ?? zoneId)
    : undefined;
  return (
    `Delivery${zoneLabel ? ` (${zoneLabel})` : ''}` +
    `${address ? ` — ${address}` : ''}` +
    `${landmark ? ` (Landmark: ${landmark})` : ''}`
  );
}

/**
 * The full order summary (who, when, how, items, totals, note, Track & pay link) under `heading`.
 * Shared by the customer's WhatsApp confirmation and the automatic copy sent to the baker.
 */
export function buildOrderMessage(
  config: ShopConfig,
  order: Order,
  products: Product[],
  origin: string,
  heading = `Hi ${config.name}! New order ${order.code}`,
): string {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const boxMap = new Map(config.boxes.map((b) => [b.id, b]));
  const slotLabel =
    order.slotId === null
      ? 'To be confirmed'
      : (config.slots.find((s) => s.id === order.slotId)?.label ?? order.slotId);

  const linesText =
    order.lines.length > 0
      ? order.lines.map((l) => formatOrderLine(l, productMap, boxMap)).join('\n')
      : '• Custom order';

  const deliveryDetails = formatFulfilmentMethod(
    config,
    order.method,
    order.zone,
    order.address,
    order.landmark,
  );

  return [
    heading,
    `Name: ${order.customerName} (${order.whatsapp})`,
    `When: ${order.fulfilDate} · ${slotLabel}`,
    `Method: ${deliveryDetails}`,
    '',
    linesText,
    '',
    `Subtotal: ${formatInr(order.subtotalPaise)}`,
    ...(order.deliveryPaise > 0 ? [`Delivery: ${formatInr(order.deliveryPaise)}`] : []),
    `Total: ${formatInr(order.totalPaise)}`,
    ...(order.depositPaise > 0 ? [`Advance (by UPI once confirmed): ${formatInr(order.depositPaise)}`] : []),
    ...(order.note ? [`Note: ${order.note}`] : []),
    '',
    trackAndPayLine(config.slug, order, origin),
  ].join('\n');
}

/**
 * Builds a pre-filled WhatsApp URL addressed to the shop with the full order summary.
 * `origin` (e.g. `window.location.origin`) makes the Track & pay link absolute.
 */
export function buildWhatsAppOrderUrl(
  config: ShopConfig,
  order: Order,
  products: Product[],
  origin: string,
): string {
  return buildWaUrl(config.whatsapp, buildOrderMessage(config, order, products, origin));
}

/** What the customer filled in at checkout, before the order is saved. */
export interface BackupOrderDraft {
  customerName: string;
  whatsapp: string;
  method: Order['method'];
  zone?: string;
  address?: string;
  landmark?: string;
  fulfilDate: string;
  slotId: string | null;
  lines: TrayLine[];
  note?: string;
}

/**
 * Plan B when our order system can't be reached: a WhatsApp message to the shop with the whole order,
 * so the customer can still place it by hand. No order code yet; the baker confirms the final total.
 */
export function buildWhatsAppBackupOrderUrl(config: ShopConfig, draft: BackupOrderDraft, products: Product[]): string {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const boxMap = new Map(config.boxes.map((b) => [b.id, b]));
  const slotLabel =
    draft.slotId === null ? 'To be confirmed' : (config.slots.find((s) => s.id === draft.slotId)?.label ?? draft.slotId);
  const subtotalPaise = draft.lines.reduce((sum, l) => sum + l.pricePaise, 0);
  const parts = [
    `Hi ${config.name}! I'd like to place an order (your website couldn't save it, so I'm sending it here)`,
    `Name: ${draft.customerName} (${draft.whatsapp})`,
    `When: ${draft.fulfilDate} · ${slotLabel}`,
    `Method: ${formatFulfilmentMethod(config, draft.method, draft.zone, draft.address, draft.landmark)}`,
    '',
    ...draft.lines.map((l) => formatOrderLine(l, productMap, boxMap)),
    '',
    `Items total: ${formatInr(subtotalPaise)}${draft.method === 'delivery' ? ' + delivery' : ''}`,
    ...(draft.note ? [`Note: ${draft.note}`] : []),
    'Please confirm the order and the final total.',
  ];
  return buildWaUrl(config.whatsapp, parts.join('\n'));
}

/**
 * Builds a pre-filled WhatsApp URL from the shop to the customer with their Track & pay link.
 */
export function buildWhatsAppCustomerOrderUrl(config: ShopConfig, order: Order, origin: string): string {
  const parts = [
    `Hi ${order.customerName}, this is ${config.name} about your order ${order.code}.`,
    ...(order.paymentStatus === 'unpaid' && order.depositPaise > 0
      ? [`Advance to pay: ${formatInr(order.depositPaise)} (UPI link below)`]
      : []),
    ...(order.method === 'pickup' ? [`Pickup from: ${config.address}`, `Map: ${config.mapsUrl}`] : []),
    trackAndPayLine(config.slug, order, origin),
  ];
  return buildWaUrl(order.whatsapp, parts.join('\n'));
}

/**
 * Builds a pre-filled WhatsApp URL addressed to the shop for a custom cake enquiry.
 */
export function buildWhatsAppEnquiryUrl(config: ShopConfig, enquiry: Enquiry): string {
  const methodLine = formatFulfilmentMethod(
    config,
    enquiry.method,
    enquiry.zone,
    enquiry.address,
    enquiry.landmark,
  );

  const parts = [
    `Hi ${config.name}! Custom cake enquiry`,
    `Name: ${enquiry.customerName} (${enquiry.whatsapp})`,
    ...(enquiry.company ? [`Company: ${enquiry.company}`] : []),
    `Occasion: ${enquiry.occasion}`,
    `Needed on: ${enquiry.neededDate}`,
    `Weight: ${enquiry.weightKg} kg${enquiry.servings ? ` (~${enquiry.servings} servings)` : ''}`,
    `Flavour: ${enquiry.flavour} (${enquiry.eggless ? 'Eggless' : 'Regular'})`,
    ...(enquiry.budget ? [`Budget: ${enquiry.budget}`] : []),
    `Method: ${methodLine}`,
    ...(enquiry.notes ? [`Notes: ${enquiry.notes}`] : []),
    ...(enquiry.photoUrls.length === 0
      ? []
      : enquiry.photoUrls.every(isPhotoLink)
        ? [`Reference photos (${enquiry.photoUrls.length}):`, ...enquiry.photoUrls]
        : [`Reference photos (${enquiry.photoUrls.length}): I'll share them in this chat`]),
  ];

  return buildWaUrl(config.whatsapp, parts.join('\n'));
}

/**
 * Builds a pre-filled WhatsApp URL addressed to the customer with the shop's quote.
 * Once the enquiry is converted, pass the order (and site origin) to add its code and Track & pay link.
 */
export function buildWhatsAppQuoteUrl(
  config: ShopConfig,
  enquiry: Enquiry,
  link?: { order: Pick<Order, 'code' | 'accessToken'>; origin: string },
): string {
  const quotePaise = enquiry.quotePaise ?? 0;
  let totalPaise = quotePaise;
  let deliveryPaise = 0;

  if (enquiry.method === 'delivery' && enquiry.zone) {
    try {
      const totals = calculateEnquiryTotalPaise(config, quotePaise, enquiry.method, enquiry.zone);
      totalPaise = totals.totalPaise;
      deliveryPaise = totals.deliveryPaise;
    } catch {
      totalPaise = quotePaise;
    }
  }

  const parts = [
    `Hi ${enquiry.customerName}, here is your quote from ${config.name}!`,
    ...(link ? [`Order code: ${link.order.code}`] : []),
    `For: ${enquiry.occasion} (${enquiry.weightKg} kg ${enquiry.flavour}${enquiry.eggless ? ', Eggless' : ''}) on ${enquiry.neededDate}`,
    `Cake quote: ${formatInr(quotePaise)}`,
    ...(deliveryPaise > 0 ? [`Delivery: ${formatInr(deliveryPaise)}`] : []),
    `Total: ${formatInr(totalPaise)}`,
    ...(enquiry.depositPaise && enquiry.depositPaise > 0
      ? [`Advance deposit to confirm: ${formatInr(enquiry.depositPaise)}`]
      : []),
    ...(enquiry.quoteNote ? [`Note: ${enquiry.quoteNote}`] : []),
    ...(link ? [trackAndPayLine(config.slug, link.order, link.origin)] : []),
  ];

  return buildWaUrl(enquiry.whatsapp, parts.join('\n'));
}
