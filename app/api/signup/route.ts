import { runJsonRoute } from '@/lib/server/json-route';
import { RATE_RULES } from '@/lib/server/rate-limit';
import { handleSignup } from '@/lib/server/signup';

/** POST /api/signup: creates the signed-in baker's shop. */
export async function POST(request: Request) {
  return runJsonRoute(request, '', async (deps, _slug, body) => {
    const { getSessionUser } = await import('@/lib/auth/server');
    const user = await getSessionUser();
    return handleSignup(deps, user?.id ?? null, body);
  }, RATE_RULES.signup);
}
