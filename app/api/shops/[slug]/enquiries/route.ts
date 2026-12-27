import { handleCreateEnquiry } from '@/lib/server/create-enquiry';
import { runJsonRoute } from '@/lib/server/json-route';
import { RATE_RULES } from '@/lib/server/rate-limit';
import { EnquiryInputSchema } from '@/lib/schemas';

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return runJsonRoute(request, slug, handleCreateEnquiry, RATE_RULES.enquiries, {
    humanCheck: true,
    // Only a well-formed request counts against the shop's hourly limit (audit finding 7).
    countForShop: (body) => EnquiryInputSchema.safeParse(body).success,
  });
}
