import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AutoCheckDeps, AutoUpdate, DueDeps } from '@/lib/server/fssai-auto';
import { verifierFromEnv } from '@/lib/server/fssai-verifiers';
import { checkFromRow, fail, type CheckRow } from '@/lib/server/fssai-rows';
import { adminClient } from '@/lib/server/supabase-admin';

// Service-role writes of the automatic FSSAI check, and the daily job's list of due checks.

/** The columns one automatic-check result changes. */
export function autoUpdateColumns(update: AutoUpdate): Record<string, unknown> {
  switch (update.kind) {
    case 'approved':
      return {
        status: 'approved',
        name_on_record: update.nameOnRecord,
        valid_till: update.validTill,
        checked_at: update.checkedAt,
        ...(update.markAuto ? { check_source: 'auto', checked_by: null } : {}),
        auto_provider: update.provider,
        auto_outcome: 'match',
        auto_record: update.record,
        review_reason: null,
        reject_reason: null,
        auto_attempts: 0,
        next_check_at: update.nextCheckAt,
      };
    case 'review':
      return {
        status: 'pending',
        name_on_record: null,
        valid_till: null,
        check_source: null,
        auto_provider: update.provider,
        auto_outcome: update.outcome,
        auto_record: update.record,
        review_reason: update.reason,
        next_check_at: null,
        reminders_sent: [],
      };
    case 'retry':
      return { status: 'checking', auto_provider: update.provider, auto_attempts: update.attempts, next_check_at: update.nextCheckAt };
    case 'recheck_later':
      return { next_check_at: update.nextCheckAt };
  }
}

/** Shop name, area and the owners' own account names, for the automatic match. */
export function autoCheckDeps(db: SupabaseClient): AutoCheckDeps {
  return {
    verifier: verifierFromEnv(),
    async bakerFacts(shopId) {
      const { data: shop, error } = await db.from('shops').select('config').eq('id', shopId).maybeSingle();
      if (error) fail('getShopForFssai', error);
      const config = (shop?.config ?? {}) as { name?: unknown; area?: unknown };
      const names = [typeof config.name === 'string' ? config.name : ''];
      const { data: owners, error: ownersError } = await db.from('staff').select('user_id').eq('shop_id', shopId).eq('role', 'owner');
      if (ownersError) fail('listOwnersForFssai', ownersError);
      for (const { user_id } of (owners ?? []) as { user_id: string }[]) {
        const meta = (await db.auth.admin.getUserById(user_id)).data.user?.user_metadata as Record<string, unknown> | undefined;
        for (const key of ['full_name', 'name']) if (typeof meta?.[key] === 'string') names.push(meta[key] as string);
      }
      return { names: [...new Set(names.filter((n) => n.trim()))], ...(typeof config.area === 'string' ? { area: config.area } : {}) };
    },
    async applyAutoUpdate(shopId, update) {
      const { error } = await db.from('fssai_checks').update(autoUpdateColumns(update)).eq('shop_id', shopId);
      if (error) fail('saveFssaiAutoCheck', error);
    },
    now: () => new Date(),
  };
}

/** Deps for the daily job: retries of "checking" numbers and 90-day rechecks. */
export function createDueCheckDeps(): DueDeps {
  const { db } = adminClient();
  return {
    ...autoCheckDeps(db),
    async listDue(now, limit) {
      const { data, error } = await db
        .from('fssai_checks')
        .select('*')
        .in('status', ['checking', 'approved'])
        .or(`next_check_at.is.null,next_check_at.lte.${now.toISOString()}`)
        .order('next_check_at', { ascending: true, nullsFirst: true })
        .limit(limit);
      if (error) fail('listDueFssaiChecks', error);
      return ((data ?? []) as CheckRow[]).map((row) => ({ shopId: row.shop_id, check: checkFromRow(row) }));
    },
  };
}
