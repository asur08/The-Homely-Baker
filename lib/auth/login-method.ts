// The site only offers Google and emailed codes. A login made with a password can only come from
// someone calling Supabase's sign-up API directly (for example to pre-create a baker's account),
// so it never counts as a baker or an admin here (security audit, 26 Dec 2026).

/** The sign-in methods a Supabase login token lists in its "amr" claim, e.g. ["otp"]. */
export function loginMethods(accessToken: string | null | undefined): string[] {
  const payload = accessToken?.split('.')[1];
  if (!payload) return [];
  try {
    const json = JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) as {
      amr?: unknown;
    };
    if (!Array.isArray(json.amr)) return [];
    return json.amr
      .map((entry) => (typeof entry === 'string' ? entry : (entry as { method?: unknown })?.method))
      .filter((method): method is string => typeof method === 'string');
  } catch {
    return [];
  }
}

/** True when the login token says a password was used. */
export const usedPasswordLogin = (accessToken: string | null | undefined): boolean =>
  loginMethods(accessToken).includes('password');
