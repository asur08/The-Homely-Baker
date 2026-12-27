export type KitchenAccess = 'allow' | 'login' | 'forbidden';

/** Who may open a kitchen: anyone in demo mode; in live mode only signed-in staff of that shop. */
export function resolveKitchenAccess(a: { mode: 'demo' | 'live'; userId: string | null; isStaff: boolean }): KitchenAccess {
  if (a.mode === 'demo') return 'allow';
  if (!a.userId) return 'login';
  return a.isStaff ? 'allow' : 'forbidden';
}

/**
 * A same-site path to go to after login, or null for anything that could leave the site. Tabs,
 * newlines and other control characters are refused: a browser drops them, so "/\t/evil.example"
 * would become "//evil.example", another site (security audit, findings 37 and 38).
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return null;
  if (/[\u0000-\u001F\u007F\s]/.test(next)) return null;
  try {
    const base = 'https://check.invalid';
    const url = new URL(next, base);
    if (url.origin !== base) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
