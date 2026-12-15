// Pure access rules for the baker kitchen. No Supabase imports, so tests and demo mode stay light.

export type KitchenAccess = 'allow' | 'login' | 'forbidden';

/** Demo mode needs no login. Live mode needs a signed-in user who is staff of this shop. */
export function resolveKitchenAccess(a: { mode: 'demo' | 'live'; userId: string | null; isStaff: boolean }): KitchenAccess {
  if (a.mode === 'demo') return 'allow';
  if (!a.userId) return 'login';
  return a.isStaff ? 'allow' : 'forbidden';
}

/**
 * A `?next=` value is only followed when it is a path on this site. Full URLs,
 * protocol-relative `//host` and `/\host` tricks are dropped, so login can't bounce a baker elsewhere.
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith('/')) return null;
  if (next.startsWith('//') || next.startsWith('/\\')) return null;
  if (/[\u0000-\u001f\\]/.test(next)) return null;
  return next;
}
