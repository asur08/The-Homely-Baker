import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AutoCheckDeps, AutoUpdate, DueDeps } from '@/lib/server/fssai-auto';
import { ownerNamesFromUser } from '@/lib/server/fssai-owner-names';
import { siteUrl } from '@/lib/brand';
import { platformAdminEmails } from '@/lib/fssai';
import { reminderSenderFromEnv } from '@/lib/server/fssai-reminders';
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
        review_reason: update.lookLater ?? null,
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

/**
 * Shop name, area and the owners' names as Google gave them, for the automatic match. Only the
 * names on a sign-in provider's record count: user_metadata can be changed by the user at will
 * (audit findings 5, 15).
 */
export function autoCheckDeps(db: SupabaseClient): AutoCheckDeps {
  return {
    verifier: verifierFromEnv(),
    async bakerFacts(shopId) {
      const { data: shop, error } = await db.from('shops').select('config').eq('id', shopId).maybeSingle();
      if (error) fail('getShopForFssai', error);
      const config = (shop?.config ?? {}) as { name?: unknown; area?: unknown };
      const names = [typeof config.name === 'string' ? config.name : ''];
      const trustedNames: string[] = [];
      const { data: owners, error: ownersError } = await db.from('staff').select('user_id').eq('shop_id', shopId).eq('role', 'owner');
      if (ownersError) fail('listOwnersForFssai', ownersError);
      for (const { user_id } of (owners ?? []) as { user_id: string }[]) {
        const owner = ownerNamesFromUser((await db.auth.admin.getUserById(user_id)).data.user);
        names.push(...owner);
        trustedNames.push(...owner);
      }
      return {
        names: [...new Set(names.filter((n) => n.trim()))],
        trustedNames: [...new Set(trustedNames)],
        ...(typeof config.area === 'string' ? { area: config.area } : {}),
      };
    },
    async applyAutoUpdate(shopId, update, basis) {
      let query = db.from('fssai_checks').update(autoUpdateColumns(update)).eq('shop_id', shopId);
      // Only the submission this result was worked out for (audit finding 40).
      if (basis) query = query.eq('fssai_number', basis.fssaiNumber).eq('submitted_at', basis.submittedAt);
      // And only while it is still in the state the result was worked out from, so an admin's
      // decision made while the lookup ran is never overwritten.
      if (basis?.status) query = query.eq('status', basis.status);
      const { error } = await query;
      if (error) fail('saveFssaiAutoCheck', error);
    },
    async numberUsedByAnotherShop(shopId, fssaiNumber) {
      const { data, error } = await db
        .from('fssai_checks')
        .select('shop_id')
        .eq('fssai_number', fssaiNumber)
        .neq('shop_id', shopId)
        .in('status', ['checking', 'pending', 'approved'])
        .limit(1);
      if (error) fail('findFssaiNumberElsewhere', error);
      return (data ?? []).length > 0;
    },
    async notifyReview(shopId, fssaiNumber, reason) {
      const send = reminderSenderFromEnv();
      const to = platformAdminEmails();
      if (!send || to.length === 0) {
        console.error('[fssai-auto] a number waits for a hand check, but no admin email is set up', shopId);
        return;
      }
      const { data: shop, error } = await db.from('shops').select('slug, config').eq('id', shopId).maybeSingle();
      if (error) fail('getShopForFssaiAlert', error);
      const config = (shop?.config ?? {}) as { name?: unknown };
      const name = typeof config.name === 'string' && config.name.trim() ? config.name.trim() : (shop?.slug as string) ?? shopId;
      await send({ to, ...reviewAlertEmail(name, fssaiNumber, reason, siteUrl()) });
    },
    now: () => new Date(),
  };
}

/** The email the admins get when a number waits for a hand check. Plain text, no secrets. */
export function reviewAlertEmail(shopName: string, fssaiNumber: string, reason: string, site: string) {
  return {
    subject: `FSSAI number to check by hand: ${shopName}`,
    text: [
      `${shopName} sent FSSAI number ${fssaiNumber}, and it is waiting for you.`,
      '',
      `Why: ${reason}`,
      '',
      `Their shop goes live once you approve it here: ${site}/admin/fssai`,
    ].join('\n'),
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
        // Waiting or approved numbers that are due, and numbers no check service ever looked at
        // (see neverLookedUp; those have no next_check_at). One filter, so PostgREST reads it as one.
        .or(
          `and(status.in.(checking,approved),or(next_check_at.is.null,next_check_at.lte.${now.toISOString()})),` +
            'and(status.eq.pending,auto_provider.is.null)',
        )
        .order('next_check_at', { ascending: true, nullsFirst: true })
        .limit(limit);
      if (error) fail('listDueFssaiChecks', error);
      return ((data ?? []) as CheckRow[]).map((row) => ({ shopId: row.shop_id, check: checkFromRow(row) }));
    },
  };
}
