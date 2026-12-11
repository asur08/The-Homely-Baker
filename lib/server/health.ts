import type { HandlerResult } from '@/lib/server/handler-utils';

export interface HealthDeps {
  /** `live` (Supabase) or `demo` (browser storage, no database to check). */
  mode: 'live' | 'demo';
  /** Throws if the database can't be reached. Null when its settings are missing. */
  pingDatabase: (() => Promise<void>) | null;
  now(): Date;
}

/**
 * The answer for /api/health, which an uptime monitor checks every few minutes.
 * 200 = all good; 503 = something is down, so the monitor alerts us before bakers notice.
 * Never includes error details: anyone can open this address.
 */
export async function checkHealth(deps: HealthDeps): Promise<HandlerResult> {
  const checkedAt = deps.now().toISOString();
  if (deps.mode === 'demo') return { status: 200, body: { ok: true, mode: 'demo', database: 'not_used', checkedAt } };
  if (!deps.pingDatabase) {
    return { status: 503, body: { ok: false, mode: 'live', database: 'not_configured', checkedAt } };
  }
  try {
    await deps.pingDatabase();
    return { status: 200, body: { ok: true, mode: 'live', database: 'ok', checkedAt } };
  } catch (e) {
    console.error('[health] database check failed', e instanceof Error ? e.message : e);
    return { status: 503, body: { ok: false, mode: 'live', database: 'down', checkedAt } };
  }
}
