import { safeNextPath } from '@/lib/auth/access';

export interface AuthCallbackInput {
  code: string | null;
  next: string | null;
  origin: string;
  exchangeCode(code: string): Promise<void>;
  getMyShopSlugs(): Promise<string[]>;
}

/**
 * Resolves where an OAuth PKCE callback should redirect after exchanging the code for a session.
 * Existing bakers land in their kitchen; new bakers land in `/signup`.
 */
export async function handleAuthCallback({
  code,
  next,
  origin,
  exchangeCode,
  getMyShopSlugs,
}: AuthCallbackInput): Promise<string> {
  if (!code) return `${origin}/login?error=oauth`;
  try {
    await exchangeCode(code);
  } catch {
    return `${origin}/login?error=oauth`;
  }

  const safe = safeNextPath(next);
  if (safe) return `${origin}${safe}`;

  const slugs = await getMyShopSlugs().catch(() => [] as string[]);
  return `${origin}${slugs[0] ? `/s/${slugs[0]}/kitchen` : '/signup'}`;
}
