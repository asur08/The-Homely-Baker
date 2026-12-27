import { REPORT_ERROR_MESSAGES } from '@/lib/payment-report';
import { PaymentReportInputSchema } from '@/lib/schemas';
import { parseInput, unknownShop, type HandlerResult, type ShopBundle } from '@/lib/server/handler-utils';
import type { Order } from '@/lib/types';

/** The database refused the report; `code` is one of the keys of REPORT_ERROR_MESSAGES. */
export class PaymentReportRefused extends Error {
  constructor(readonly code: string) {
    super(`payment report refused: ${code}`);
    this.name = 'PaymentReportRefused';
  }
}

export interface PaymentReportDeps {
  getShop(slug: string): Promise<ShopBundle | null>;
  /**
   * Runs report_payment_for_customer (migration 0021). Throws PaymentReportRefused when the
   * database says no (wrong link, nothing owed, reference used, too many reports).
   */
  reportPayment(slug: string, code: string, token: string, reference: string, payerName?: string): Promise<Order>;
  /** Emails the shop's owners after the reply goes out. Optional; must not throw. */
  emailBakerPaymentReport?(shop: ShopBundle, order: Order): void;
  /** Phone alerts to the shop's staff after the reply goes out. Optional; must not throw. */
  pushBakerPaymentReport?(shop: ShopBundle, order: Order): void;
}

const REFUSED_STATUS: Record<string, number> = {
  bad_reference: 400,
  bad_payer_name: 400,
  order_not_found: 404,
  not_payable: 409,
  reports_closed: 409,
  too_many_reports: 409,
  reference_used: 409,
};

/**
 * The customer's "I've paid" report. Saves it as waiting and alerts the baker, who checks their
 * own bank or UPI app. Never marks the order paid: the reference is only the customer's word.
 */
export async function handleReportPayment(deps: PaymentReportDeps, slug: string, body: unknown): Promise<HandlerResult> {
  const parsed = parseInput(PaymentReportInputSchema, body);
  if (!parsed.ok) return parsed.result;
  const { code, token, reference, payerName } = parsed.data;

  const shop = await deps.getShop(slug);
  if (!shop) return unknownShop();

  let order: Order;
  try {
    order = await deps.reportPayment(slug, code, token, reference, payerName);
  } catch (e) {
    if (e instanceof PaymentReportRefused && e.code in REFUSED_STATUS) {
      return { status: REFUSED_STATUS[e.code], body: { code: e.code, message: REPORT_ERROR_MESSAGES[e.code] } };
    }
    throw e;
  }

  try {
    deps.emailBakerPaymentReport?.(shop, order);
  } catch (emailError) {
    console.error('[baker-email] could not schedule the payment report email', emailError);
  }
  try {
    deps.pushBakerPaymentReport?.(shop, order);
  } catch (pushError) {
    console.error('[push] could not schedule the payment report alert', pushError);
  }
  return { status: 201, body: { order } };
}
