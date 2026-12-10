import { runJsonRoute } from '@/lib/server/json-route';
import { RATE_RULES } from '@/lib/server/rate-limit';
import { handleCreateUpload } from '@/lib/server/uploads';

/** POST /api/shops/<slug>/uploads: a one-time link to upload one photo to our storage. */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return runJsonRoute(
    request,
    slug,
    async (deps, shopSlug, body) => {
      const { isStaffOf } = await import('@/lib/auth/server');
      return handleCreateUpload({ ...deps, isStaff: isStaffOf }, shopSlug, body);
    },
    RATE_RULES.uploads,
  );
}
