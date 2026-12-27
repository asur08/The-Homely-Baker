import { buildCustomerList } from '@/lib/customers';
import { itemName } from '@/lib/tray-format';
import type { Enquiry, Expense, Order, OrderFeedback, Product, ShopConfig, ShopOffer, TrayLine } from '@/lib/types';

/** Everything a baker can download from the kitchen: their shop's data, nobody else's. */
export interface ShopDataBundle {
  shop: ShopConfig;
  products: Product[];
  orders: Order[];
  enquiries: Enquiry[];
  feedback: OrderFeedback[];
  offers: ShopOffer[];
  expenses: Expense[];
  /** Cost of making each item, by product id, in paise. */
  productCosts: Record<string, number>;
}

type Cell = string | number | boolean | null | undefined;

/** Rupees with two decimals, for spreadsheets (the app itself keeps paise). */
const rupees = (paise: number) => (paise / 100).toFixed(2);

/**
 * One CSV cell. Text a customer typed that starts with = + - @ (even after spaces or control
 * characters) is prefixed with ' so a spreadsheet shows it as text instead of running it as a
 * formula. Every text cell is quoted, so a ; or tab inside it can't start a new cell in a
 * spreadsheet that splits on those (security audit, finding 39).
 */
function csvCell(value: Cell): string {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'string') return String(value);
  let text = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  if (/^[\s\u0000-\u001F]*[=+\-@]/.test(text) || /^[\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/** A CSV file that Excel and Google Sheets open correctly, ₹ and Malayalam included. */
export function toCsv(header: string[], rows: Cell[][]): string {
  return '﻿' + [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

function lineText(line: TrayLine, products: Map<string, Product>, shop: ShopConfig): string {
  if (line.type === 'box') {
    const box = line.name ?? shop.boxes.find((b) => b.id === line.boxId)?.name ?? line.boxId;
    return `${box} (${line.items.map((i) => `${i.qty}x ${itemName(i.productId, i.name, products)}`).join(', ')})`;
  }
  return `${line.qty}x ${itemName(line.productId, line.name, products)}`;
}

export function ordersCsv({ shop, products, orders }: ShopDataBundle): string {
  const byId = new Map(products.map((p) => [p.id, p]));
  const slotLabel = (id: string | null) => (id === null ? '' : (shop.slots.find((s) => s.id === id)?.label ?? id));
  return toCsv(
    ['Order code', 'Placed at', 'For date', 'Time slot', 'Status', 'Payment', 'Customer', 'WhatsApp', 'Instagram',
      'Pickup or delivery', 'Address', 'Landmark', 'Items', 'Items total (₹)', 'Delivery (₹)', 'Total (₹)',
      'Paid (₹)', 'Deposit (₹)', 'Note', 'Came from', 'Payment reported (UPI ref)'],
    orders.map((o) => [
      o.code, o.createdAt, o.fulfilDate, slotLabel(o.slotId), o.status, o.paymentStatus, o.customerName, o.whatsapp,
      o.instagram, o.method, o.address, o.landmark, o.lines.map((l) => lineText(l, byId, shop)).join('; '),
      rupees(o.subtotalPaise), rupees(o.deliveryPaise), rupees(o.totalPaise), rupees(o.paidPaise),
      rupees(o.depositPaise), o.note, o.source === 'site' ? 'website' : 'enquiry',
      o.paymentReport
        ? `${o.paymentReport.reference} (${o.paymentReport.state === 'waiting' ? 'to check' : 'not found'})`
        : '',
    ]),
  );
}

export function customersCsv({ products, orders, enquiries }: ShopDataBundle): string {
  return toCsv(
    ['Name', 'WhatsApp', 'Orders', 'Cancelled', 'Enquiries', 'Total spent (₹)', 'First order', 'Last order', 'Favourite item'],
    buildCustomerList(orders, enquiries, products).map((c) => [
      c.name, c.whatsapp, c.orderCount, c.cancelledCount, c.enquiryCount, rupees(c.totalSpentPaise),
      c.firstOrderDate, c.lastOrderDate, c.favouriteItem,
    ]),
  );
}

export function menuCsv({ products, productCosts }: ShopDataBundle): string {
  return toCsv(
    ['Item', 'Category', 'Price (₹)', 'Unit', 'Your cost (₹)', 'Eggless', 'Veg', 'Notice (hours)', 'On the menu', 'Tags'],
    products.map((p) => [
      p.name, p.category, rupees(p.pricePaise), p.unit,
      productCosts[p.id] === undefined ? '' : rupees(productCosts[p.id]),
      p.eggless ? 'yes' : 'no', p.veg ? 'yes' : 'no', p.leadHours, p.active ? 'yes' : 'no', p.tags.join('; '),
    ]),
  );
}

/**
 * Everything in one file, for keeping or moving to another system. Order and enquiry links' secret keys
 * are left out, so sharing the file with an accountant can't open customers' order pages.
 */
export function everythingJson(data: ShopDataBundle, exportedAt: Date): string {
  const { shop, products, orders, enquiries, feedback, offers, expenses, productCosts } = data;
  return JSON.stringify(
    {
      exportedAt: exportedAt.toISOString(),
      note: 'Money values ending in Paise are in paise: divide by 100 for rupees.',
      shop,
      products,
      productCosts,
      orders: orders.map(({ accessToken: _token, ...rest }) => (void _token, rest)),
      enquiries,
      customers: buildCustomerList(orders, enquiries, products),
      feedback,
      offers,
      expenses,
    },
    null,
    2,
  );
}
