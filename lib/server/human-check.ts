import { HUMAN_CHECK_HEADER } from '@/lib/human-check-token';
import type { HandlerResult } from '@/lib/server/handler-utils';

// Cloudflare Turnstile: a free "are you human" check that most people never see. It is switched
// on by setting TURNSTILE_SECRET_KEY (server) and NEXT_PUBLIC_TURNSTILE_SITE_KEY (browser) in
// Vercel. With no secret key set, every request passes, exactly as before.

export { HUMAN_CHECK_HEADER };
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export const humanCheckFailed = (): HandlerResult => ({
  status: 403,
  body: {
    code: 'human_check',
    message: 'Please tick the "I am human" check above the button and try again.',
  },
});

/**
 * True when the request carries a valid Turnstile token, or when the check is switched off.
 * Turnstile being down lets requests through (a real order matters more than a fake one), and
 * logs it.
 */
export async function passesHumanCheck(
  request: Request,
  ip: string,
  { secret = process.env.TURNSTILE_SECRET_KEY?.trim(), fetchFn = fetch }: { secret?: string; fetchFn?: typeof fetch } = {},
): Promise<boolean> {
  if (!secret) return true;
  const token = request.headers.get(HUMAN_CHECK_HEADER)?.trim();
  if (!token || token.length > 2048) return false;
  try {
    const form = new URLSearchParams({ secret, response: token });
    if (ip && ip !== 'unknown') form.set('remoteip', ip);
    const res = await fetchFn(VERIFY_URL, { method: 'POST', body: form, signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`Turnstile answered ${res.status}`);
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (e) {
    console.error('[human-check] could not reach Turnstile, letting the request through', e);
    return true;
  }
}
