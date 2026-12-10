export type KitchenAccess = 'allow' | 'login' | 'forbidden';

/** Who may open a kitchen: anyone in demo mode; in live mode only signed-in staff of that shop. */
export function resolveKitchenAccess(a: { mode: 'demo' | 'live'; userId: string | null; isStaff: boolean }): KitchenAccess {
  if (a.mode === 'demo') return 'allow';
  if (!a.userId) return 'login';
  return a.isStaff ? 'allow' : 'forbidden';
}
