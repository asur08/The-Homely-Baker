import { describe, expect, it, vi } from 'vitest';
import {
  groupUpiReference,
  isValidUpiReference,
  maskUpiReference,
  nextPaymentFor,
  normalizeUpiReference,
  paymentAfterFound,
  reportBlockFor,
} from '@/lib/payment-report';
import { orderFromRow, orderToRow, type OrderRow } from '@/lib/repo/supabase-mappers';
import { PaymentReportInputSchema } from '@/lib/schemas';
import { paymentReportEmail } from '@/lib/server/baker-email';
import { handleReportPayment, PaymentReportRefused, type PaymentReportDeps } from '@/lib/server/payment-report';
import { paymentReportPush } from '@/lib/server/push';
import { RATE_RULES } from '@/lib/server/rate-limit';
import { buildUpiLink } from '@/lib/upi';
import type { Order } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';

const ORDER: Order = {
  id: 'o-1',
  shopSlug: config.slug,
  code: 'ED-PAY1',
  accessToken: 'tok-1',
  status: 'confirmed',
  paymentStatus: 'unpaid',
  paidPaise: 0,
  depositPaise: 20000,
  customerName: 'Riya',
  whatsapp: '9876543210',
  method: 'pickup',
  fulfilDate: '2026-12-30',
  slotId: null,
  lines: [],
  subtotalPaise: 65000,
  deliveryPaise: 0,
  totalPaise: 65000,
  source: 'site',
  createdAt: '2026-12-27T04:00:00.000Z',
  statusChangedAt: '2026-12-27T04:00:00.000Z',
};

const WAITING = {
  id: 'r-1',
  stage: 'deposit' as const,
  amountPaise: 20000,
  reference: '402133459012',
  payerName: 'Riya M',
  state: 'waiting' as const,
  reportedAt: '2026-12-27T05:00:00.000Z',
};

describe('UPI reference rules', () => {
  it('drops spaces and dashes, and takes exactly 12 digits', () => {
    expect(normalizeUpiReference(' 4021 3345-9012 ')).toBe('402133459012');
    expect(isValidUpiReference('402133459012')).toBe(true);
    expect(isValidUpiReference('40213345901')).toBe(false);
    expect(isValidUpiReference('4021334590123')).toBe(false);
    expect(isValidUpiReference('40213345901a')).toBe(false);
  });

  it('refuses one digit repeated twelve times', () => {
    expect(isValidUpiReference('000000000000')).toBe(false);
    expect(isValidUpiReference('777777777777')).toBe(false);
  });

  it('groups for the baker and masks for the customer', () => {
    expect(groupUpiReference('402133459012')).toBe('4021 3345 9012');
    expect(maskUpiReference('402133459012')).toBe('•••• 9012');
  });
});

describe('what is owed next', () => {
  it('matches the UPI link: advance, then balance, else the total', () => {
    expect(nextPaymentFor(ORDER)).toEqual({ stage: 'deposit', amountPaise: 20000 });
    expect(nextPaymentFor({ ...ORDER, paymentStatus: 'deposit_paid', paidPaise: 20000 })).toEqual({
      stage: 'balance',
      amountPaise: 45000,
    });
    expect(nextPaymentFor({ ...ORDER, depositPaise: 0 })).toEqual({ stage: 'full', amountPaise: 65000 });
    for (const order of [ORDER, { ...ORDER, paymentStatus: 'deposit_paid' as const, paidPaise: 20000 }, { ...ORDER, depositPaise: 0 }]) {
      expect(Math.round(buildUpiLink(config, order).amountRupees * 100)).toBe(nextPaymentFor(order).amountPaise);
    }
  });

  it('keeps the UPI link labels', () => {
    expect(buildUpiLink(config, ORDER).label).toBe('Pay deposit via UPI');
    expect(buildUpiLink(config, { ...ORDER, paymentStatus: 'deposit_paid', paidPaise: 20000 }).label).toBe(
      'Pay remaining balance',
    );
    expect(buildUpiLink(config, { ...ORDER, depositPaise: 0 }).label).toBe('Pay via UPI');
  });
});

describe('when a customer may report', () => {
  it('only for a confirmed order with something owed', () => {
    expect(reportBlockFor(ORDER)).toBeNull();
    expect(reportBlockFor({ ...ORDER, status: 'preparing' })).toBeNull();
    expect(reportBlockFor({ ...ORDER, status: 'new' })).toBe('not_payable');
    expect(reportBlockFor({ ...ORDER, status: 'handed' })).toBe('not_payable');
    expect(reportBlockFor({ ...ORDER, status: 'cancelled' })).toBe('not_payable');
    expect(reportBlockFor({ ...ORDER, paymentStatus: 'paid', paidPaise: 65000 })).toBe('not_payable');
  });

  it('closes after 2 "can\'t find it" answers and after 5 reports', () => {
    expect(reportBlockFor({ ...ORDER, paymentReportMisses: 1 })).toBeNull();
    expect(reportBlockFor({ ...ORDER, paymentReportMisses: 2 })).toBe('reports_closed');
    expect(reportBlockFor({ ...ORDER, paymentReportCount: 4 })).toBeNull();
    expect(reportBlockFor({ ...ORDER, paymentReportCount: 5 })).toBe('too_many_reports');
  });
});

describe('where "Found it" leaves the order', () => {
  it('records the advance or the full amount', () => {
    expect(paymentAfterFound(ORDER, 'deposit')).toEqual({ paymentStatus: 'deposit_paid', paidPaise: 20000 });
    expect(paymentAfterFound(ORDER, 'full')).toEqual({ paymentStatus: 'paid', paidPaise: 65000 });
    expect(paymentAfterFound({ ...ORDER, paymentStatus: 'deposit_paid', paidPaise: 20000 }, 'balance')).toEqual({
      paymentStatus: 'paid',
      paidPaise: 65000,
    });
  });

  it('never lowers a payment the baker already recorded', () => {
    expect(paymentAfterFound({ ...ORDER, paymentStatus: 'paid', paidPaise: 65000 }, 'deposit')).toEqual({
      paymentStatus: 'paid',
      paidPaise: 65000,
    });
  });
});

describe('the report input', () => {
  it('cleans the reference and an empty name', () => {
    const parsed = PaymentReportInputSchema.parse({ code: 'ED-PAY1', token: 'tok-1', reference: '4021 3345 9012', payerName: '  ' });
    expect(parsed).toEqual({ code: 'ED-PAY1', token: 'tok-1', reference: '402133459012', payerName: undefined });
  });

  it('refuses a short reference and a long name', () => {
    expect(PaymentReportInputSchema.safeParse({ code: 'A', token: 't', reference: '1234' }).success).toBe(false);
    expect(
      PaymentReportInputSchema.safeParse({ code: 'A', token: 't', reference: '402133459012', payerName: 'x'.repeat(61) }).success,
    ).toBe(false);
    expect(PaymentReportInputSchema.safeParse({ code: 'A', token: '', reference: '402133459012' }).success).toBe(false);
  });
});

describe('order rows carry the report from its own column only', () => {
  const row = (extra: Partial<OrderRow>): OrderRow =>
    ({ ...(orderToRow(ORDER) as OrderRow), ...extra }) as OrderRow;

  it('reads the column', () => {
    const order = orderFromRow(row({ payment_report: WAITING, payment_report_count: 1, payment_report_misses: 0 }), config.slug);
    expect(order.paymentReport).toEqual(WAITING);
    expect(order.paymentReportCount).toBe(1);
    expect(order.paymentReportMisses).toBeUndefined();
  });

  it('ignores a report hidden in details, and never writes one into details', () => {
    const order = orderFromRow(row({ details: { customerName: 'Riya', paymentReport: WAITING } }), config.slug);
    expect(order.paymentReport).toBeUndefined();
    const back = orderToRow({ ...ORDER, paymentReport: WAITING, paymentReportCount: 1, paymentReportMisses: 1 });
    expect(back.details).not.toHaveProperty('paymentReport');
    expect(back.details).not.toHaveProperty('paymentReportCount');
    expect(back.details).not.toHaveProperty('paymentReportMisses');
  });
});

describe('the report API handler', () => {
  const shop = { id: 'shop-1', config, products: [] };
  const saved: Order = { ...ORDER, paymentReport: WAITING, paymentReportCount: 1 };
  const body = { code: 'ED-PAY1', token: 'tok-1', reference: '4021 3345 9012', payerName: 'Riya M' };

  const deps = (over: Partial<PaymentReportDeps> = {}): PaymentReportDeps => ({
    getShop: async () => shop,
    reportPayment: vi.fn(async () => saved),
    emailBakerPaymentReport: vi.fn(),
    pushBakerPaymentReport: vi.fn(),
    ...over,
  });

  it('saves the report and alerts the baker, without marking anything paid', async () => {
    const d = deps();
    const result = await handleReportPayment(d, config.slug, body);
    expect(result.status).toBe(201);
    expect(d.reportPayment).toHaveBeenCalledWith(config.slug, 'ED-PAY1', 'tok-1', '402133459012', 'Riya M');
    expect((result.body as { order: Order }).order.paymentStatus).toBe('unpaid');
    expect(d.emailBakerPaymentReport).toHaveBeenCalledWith(shop, saved);
    expect(d.pushBakerPaymentReport).toHaveBeenCalledWith(shop, saved);
  });

  it('answers 400 for a bad reference before touching the database', async () => {
    const d = deps();
    const result = await handleReportPayment(d, config.slug, { ...body, reference: '000000000000' });
    expect(result.status).toBe(400);
    expect(d.reportPayment).not.toHaveBeenCalled();
  });

  it('answers 404 for an unknown shop', async () => {
    expect((await handleReportPayment(deps({ getShop: async () => null }), 'nope', body)).status).toBe(404);
  });

  it('turns database refusals into plain messages and sends no alert', async () => {
    for (const [code, status] of [
      ['order_not_found', 404],
      ['not_payable', 409],
      ['reports_closed', 409],
      ['too_many_reports', 409],
      ['reference_used', 409],
    ] as const) {
      const d = deps({ reportPayment: async () => Promise.reject(new PaymentReportRefused(code)) });
      const result = await handleReportPayment(d, config.slug, body);
      expect(result.status).toBe(status);
      expect((result.body as { code: string; message: string }).code).toBe(code);
      expect((result.body as { message: string }).message.length).toBeGreaterThan(10);
      expect(d.pushBakerPaymentReport).not.toHaveBeenCalled();
    }
  });

  it('lets other errors through to the route (500)', async () => {
    const d = deps({ reportPayment: async () => Promise.reject(new Error('db down')) });
    await expect(handleReportPayment(d, config.slug, body)).rejects.toThrow('db down');
  });

  it('a failing alert never fails the report', async () => {
    const d = deps({
      pushBakerPaymentReport: () => {
        throw new Error('push broke');
      },
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await handleReportPayment(d, config.slug, body)).status).toBe(201);
  });

  it('has its own rate limits', () => {
    expect(RATE_RULES.paymentReports).toEqual([
      { name: 'payment-reports', by: 'ip', limit: 5, windowSeconds: 600 },
      { name: 'payment-reports', by: 'shop', limit: 200, windowSeconds: 86400 },
    ]);
  });
});

describe('baker alerts', () => {
  const order: Order = { ...ORDER, paymentReport: WAITING };

  it('phone alert names the order, amount and last 4 digits only', () => {
    const push = paymentReportPush(config, order, 'https://thehomelybaker.com');
    expect(push.title).toBe('Order ED-PAY1: payment reported');
    expect(push.body).toContain('ref ending 9012');
    expect(push.body).not.toContain('402133459012');
    expect(push.url).toBe(`https://thehomelybaker.com/s/${config.slug}/kitchen`);
  });

  it('email says it is only the customer\'s word and to check the bank app', () => {
    const email = paymentReportEmail(config, order, 'https://thehomelybaker.com');
    expect(email.subject).toContain('Order ED-PAY1: customer says they paid');
    expect(email.text).toContain('UPI reference: 4021 3345 9012');
    expect(email.text).toContain('Paid from: Riya M');
    expect(email.text).toContain('only what the customer typed');
    expect(email.text).toContain('advance');
  });
});
