import { getSessionUser } from '@/lib/auth/server';
import { runJsonRoute } from '@/lib/server/json-route';
import { handleSignup } from '@/lib/server/signup';

/** Creates the signed-in baker's shop. 401 without a login, 409 when the link is taken. */
export async function POST(request: Request) {
  return runJsonRoute(request, '', async (deps, _slug, body) => {
    const user = await getSessionUser();
    return handleSignup(deps, user?.id ?? null, body);
  });
}
