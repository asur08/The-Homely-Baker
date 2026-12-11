import { countItemSales, sortBySales, type ItemSales } from '@/lib/insights/item-sales';
import { computeProofMetrics, type ProofMetrics } from '@/lib/proof';
import type { Enquiry, Expense, Order, Product } from '@/lib/types';

/** A month as `YYYY-MM`. Orders count in the month of their fulfil (hand-over) date. */
export type MonthKey = string;

export interface DepositOwed {
  orderId: string;
  code: string;
  customerName: string;
  whatsapp: string;
  fulfilDate: string;
  owedPaise: number;
}

export interface MonthReport {
  month: MonthKey;
  label: string;
  /** Same numbers as the kitchen's top strip, for this month only. */
  proof: ProofMetrics;
  /** Orders that were not cancelled. */
  orderCount: number;
  bookedPaise: number;
  collectedPaise: number;
  /** Still to collect on orders that are not cancelled (total minus paid). */
  balanceDuePaise: number;
  depositsOwed: DepositOwed[];
  depositsOwedPaise: number;
  cancelledCount: number;
  cancelledPaise: number;
  expenses: Expense[];
  expensesPaise: number;
  /** Money collected minus expenses. */
  profitPaise: number;
  bestSellers: ItemSales[];
}

export const monthOf = (date: string): MonthKey => date.slice(0, 7);

export function monthLabel(month: MonthKey): string {
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
}

/** Months that have orders or expenses, plus `current`, newest first. */
export function reportMonths(orders: Order[], expenses: Expense[], current: MonthKey): MonthKey[] {
  const months = new Set<MonthKey>([current]);
  orders.forEach((o) => months.add(monthOf(o.fulfilDate)));
  expenses.forEach((e) => months.add(monthOf(e.day)));
  return [...months].filter((m) => /^\d{4}-\d{2}$/.test(m)).sort().reverse();
}

export function buildMonthReport(
  month: MonthKey,
  data: { orders: Order[]; enquiries: Enquiry[]; expenses: Expense[]; products?: Product[] },
): MonthReport {
  const orders = data.orders.filter((o) => monthOf(o.fulfilDate) === month);
  const enquiries = data.enquiries.filter((e) => monthOf(e.neededDate) === month);
  const expenses = data.expenses.filter((e) => monthOf(e.day) === month).sort((a, b) => a.day.localeCompare(b.day));
  const proof = computeProofMetrics(orders, enquiries);
  const live = orders.filter((o) => o.status !== 'cancelled');
  const cancelled = orders.filter((o) => o.status === 'cancelled');

  const depositsOwed: DepositOwed[] = live
    // A new order's advance is only due once the baker confirms it.
    .filter((o) => o.status !== 'new' && o.depositPaise > o.paidPaise)
    .map((o) => ({
      orderId: o.id,
      code: o.code,
      customerName: o.customerName,
      whatsapp: o.whatsapp,
      fulfilDate: o.fulfilDate,
      owedPaise: o.depositPaise - o.paidPaise,
    }))
    .sort((a, b) => a.fulfilDate.localeCompare(b.fulfilDate));

  const expensesPaise = expenses.reduce((sum, e) => sum + e.amountPaise, 0);
  return {
    month,
    label: monthLabel(month),
    proof,
    orderCount: live.length,
    bookedPaise: proof.bookedPaise,
    collectedPaise: proof.collectedPaise,
    balanceDuePaise: live.reduce((sum, o) => sum + Math.max(0, o.totalPaise - o.paidPaise), 0),
    depositsOwed,
    depositsOwedPaise: depositsOwed.reduce((sum, d) => sum + d.owedPaise, 0),
    cancelledCount: cancelled.length,
    cancelledPaise: cancelled.reduce((sum, o) => sum + o.totalPaise, 0),
    expenses,
    expensesPaise,
    profitPaise: proof.collectedPaise - expensesPaise,
    bestSellers: [...countItemSales(orders, data.products).values()].sort(sortBySales).slice(0, 3),
  };
}

/** Rupees with two decimals, for spreadsheets. */
const rupees = (paise: number) => (paise / 100).toFixed(2);

/**
 * One CSV cell. Quotes when needed, and defuses text a spreadsheet would run as a formula
 * (customer names are typed by the public).
 */
export function csvCell(value: string | number): string {
  let text = String(value);
  const isNumber = /^-?\d+(\.\d+)?$/.test(text);
  if (!isNumber && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The month's report as CSV: a summary, then deposits owed, expenses and best sellers. */
export function monthReportCsv(report: MonthReport, shopName: string): string {
  const rows: (string | number)[][] = [
    ['Shop', shopName],
    ['Month', report.label],
    [],
    ['Summary', 'Amount (Rs)'],
    ['Orders (not cancelled)', report.orderCount],
    ['Money booked', rupees(report.bookedPaise)],
    ['Money collected', rupees(report.collectedPaise)],
    ['Still to collect', rupees(report.balanceDuePaise)],
    ['Deposits still owed', rupees(report.depositsOwedPaise)],
    ['Cancelled orders', report.cancelledCount],
    ['Cancelled order value', rupees(report.cancelledPaise)],
    ['Expenses', rupees(report.expensesPaise)],
    ['Profit (collected minus expenses)', rupees(report.profitPaise)],
    [],
    ['Deposits owed', 'Order', 'Date', 'WhatsApp', 'Amount (Rs)'],
    ...report.depositsOwed.map((d) => [d.customerName, d.code, d.fulfilDate, d.whatsapp, rupees(d.owedPaise)]),
    [],
    ['Expenses', 'Date', 'Amount (Rs)'],
    ...report.expenses.map((e) => [e.item, e.day, rupees(e.amountPaise)]),
    [],
    ['Best sellers', 'Units', 'Money (Rs)'],
    ...report.bestSellers.map((s) => [s.name, s.qty, rupees(s.revenuePaise)]),
  ];
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
