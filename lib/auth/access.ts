// Pure access rules for the baker kitchen. No Supabase imports, so tests and demo mode stay light.

export type KitchenAccess = 'allow' | 'login' | 'forbidden';

/** Demo mode needs no login. Live mode needs a signed-in user who is staff of this shop. */
export function resolveKitchenAccess(a: { mode: 'demo' | 'live'; userId: string | null; isStaff: boolean }): KitchenAccess {
  if (a.mode === 'demo') return 'allow';
  if (!a.userId) return 'login';
  return a.isStaff ? 'allow' : 'forbidden';
}
