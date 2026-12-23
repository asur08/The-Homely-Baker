// The browser's latest Cloudflare Turnstile token (see lib/server/human-check.ts). The HumanCheck
// widget writes it; postToApi and the problem-report form send it once, then the widget resets
// for the next try. With NEXT_PUBLIC_TURNSTILE_SITE_KEY unset there is no widget and no token.

export const HUMAN_CHECK_HEADER = 'x-human-check';

let token: string | null = null;
const resetters = new Set<() => void>();

export function setHumanCheckToken(next: string | null): void {
  token = next;
}

/** Headers for one request: the token if there is one. The token is used up either way. */
export function takeHumanCheckHeaders(): Record<string, string> {
  const current = token;
  token = null;
  resetters.forEach((reset) => reset());
  return current ? { [HUMAN_CHECK_HEADER]: current } : {};
}

/** The widget registers how to ask Turnstile for a fresh token after one is used. */
export function onHumanCheckReset(reset: () => void): () => void {
  resetters.add(reset);
  return () => resetters.delete(reset);
}

export function humanCheckSiteKey(): string | null {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null;
}
