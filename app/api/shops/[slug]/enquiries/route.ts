import { handleCreateEnquiry } from '@/lib/server/create-enquiry';
import { runJsonRoute } from '@/lib/server/json-route';

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return runJsonRoute(request, slug, handleCreateEnquiry);
}
