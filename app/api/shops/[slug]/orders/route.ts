import { handleCreateOrder } from '@/lib/server/create-order';
import { runJsonRoute } from '@/lib/server/json-route';
import { RATE_RULES } from '@/lib/server/rate-limit';
import { CheckoutInputSchema } from '@/lib/schemas';

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return runJsonRoute(request, slug, handleCreateOrder, RATE_RULES.orders, {
    humanCheck: true,
    // Only a well-formed request counts against the shop's hourly limit (audit finding 7).
    countForShop: (body) => CheckoutInputSchema.safeParse(body).success,
  });
}
