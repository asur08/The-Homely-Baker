import { runJsonRoute } from '@/lib/server/json-route';
import { handleReportPayment } from '@/lib/server/payment-report';
import { RATE_RULES } from '@/lib/server/rate-limit';
import { PaymentReportInputSchema } from '@/lib/schemas';

/** The customer's "I've paid" report (lib/server/payment-report.ts). */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return runJsonRoute(request, slug, handleReportPayment, RATE_RULES.paymentReports, {
    // Only a well-formed report counts against the shop's daily limit (audit finding 7).
    countForShop: (body) => PaymentReportInputSchema.safeParse(body).success,
  });
}
