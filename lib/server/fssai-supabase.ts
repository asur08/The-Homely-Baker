import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { FSSAI_CERTIFICATE_BUCKET } from '@/lib/fssai';
import type { FssaiAdminDeps, FssaiBakerDeps, StoredFssaiCheck } from '@/lib/server/fssai';
import { autoCheckDeps } from '@/lib/server/fssai-auto-supabase';
import { checkFromRow, fail, type CheckRow } from '@/lib/server/fssai-rows';
import type { ReminderDeps } from '@/lib/server/fssai-reminders';
import { reminderSenderFromEnv } from '@/lib/server/fssai-reminders';
import { adminClient } from '@/lib/server/supabase-admin';

// Service-role access to fssai_checks and the private certificates bucket. Every caller checks
// who is asking first (shop staff, or a platform admin) before using these.

async function getCheck(db: SupabaseClient, shopId: string): Promise<StoredFssaiCheck | null> {
  const { data, error } = await db.from('fssai_checks').select('*').eq('shop_id', shopId).maybeSingle();
  if (error) fail('getFssaiCheck', error);
  return data ? checkFromRow(data as CheckRow) : null;
}

const shopName = (config: unknown): string =>
  typeof config === 'object' && config !== null && typeof (config as { name?: unknown }).name === 'string'
    ? (config as { name: string }).name
    : '';

export function createFssaiBakerDeps(isStaff: (slug: string) => Promise<boolean>): FssaiBakerDeps {
  const { db } = adminClient();
  const bucket = () => db.storage.from(FSSAI_CERTIFICATE_BUCKET);
  return {
    ...autoCheckDeps(db),
    async getShopId(slug) {
      const { data, error } = await db.from('shops').select('id').eq('slug', slug).maybeSingle();
      if (error) fail('getShopId', error);
      return (data?.id as string | undefined) ?? null;
    },
    isStaff,
    getCheck: (shopId) => getCheck(db, shopId),
    async createCertificateUpload(path) {
      const { data, error } = await bucket().createSignedUploadUrl(path);
      if (error) fail('createCertificateUpload', error);
      return { uploadUrl: data.signedUrl };
    },
    async certificateExists(path) {
      const slash = path.lastIndexOf('/');
      const { data, error } = await bucket().list(path.slice(0, slash), { search: path.slice(slash + 1), limit: 1 });
      if (error) fail('certificateExists', error);
      return (data ?? []).some((f) => f.name === path.slice(slash + 1));
    },
    async saveSubmission(shopId, input) {
      const { error } = await db.from('fssai_checks').upsert({
        shop_id: shopId,
        fssai_number: input.fssaiNumber,
        certificate_path: input.certificatePath,
        pin_code: input.pinCode,
        consent_at: input.consentAt,
        status: input.status,
        name_on_record: null,
        valid_till: null,
        checked_at: null,
        checked_by: null,
        reject_reason: null,
        submitted_at: input.submittedAt,
        reminders_sent: [],
        check_source: null,
        auto_provider: null,
        auto_outcome: null,
        auto_record: null,
        review_reason: null,
        auto_attempts: 0,
        next_check_at: null,
        ...(input.reviewReason ? { review_reason: input.reviewReason } : {}),
      });
      if (error) fail('saveFssaiSubmission', error);
    },
    async removeCertificate(path) {
      const { error } = await bucket().remove([path]);
      if (error) fail('removeCertificate', error);
    },
    now: () => new Date(),
  };
}

export function createFssaiAdminDeps(): FssaiAdminDeps {
  const { db } = adminClient();
  return {
    async listChecks() {
      const { data, error } = await db
        .from('fssai_checks')
        .select('*, shops!inner(slug, config)')
        .order('submitted_at', { ascending: false })
        .limit(500);
      if (error) fail('listFssaiChecks', error);
      return ((data ?? []) as (CheckRow & { shops: { slug: string; config: unknown } })[]).map((row) => ({
        ...checkFromRow(row),
        shopId: row.shop_id,
        shopSlug: row.shops.slug,
        shopName: shopName(row.shops.config) || row.shops.slug,
      }));
    },
    getCheck: (shopId) => getCheck(db, shopId),
    async approve(shopId, input, expected) {
      const { data, error } = await db
        .from('fssai_checks')
        .update({
          status: 'approved',
          name_on_record: input.nameOnRecord,
          valid_till: input.validTill,
          checked_at: input.checkedAt,
          checked_by: input.checkedBy,
          reject_reason: null,
          check_source: 'manual',
          review_reason: null,
          next_check_at: input.nextCheckAt,
          ...(input.resetReminders ? { reminders_sent: [] } : {}),
        })
        .eq('shop_id', shopId)
        .eq('fssai_number', expected.fssaiNumber)
        .eq('submitted_at', expected.submittedAt)
        .select('shop_id');
      if (error) fail('approveFssai', error);
      return (data ?? []).length > 0;
    },
    async reject(shopId, input, expected) {
      const { data, error } = await db
        .from('fssai_checks')
        .update({
          status: 'rejected',
          reject_reason: input.reason,
          checked_at: input.checkedAt,
          checked_by: input.checkedBy,
          name_on_record: null,
          valid_till: null,
          reminders_sent: [],
          check_source: null,
          next_check_at: null,
        })
        .eq('shop_id', shopId)
        .eq('fssai_number', expected.fssaiNumber)
        .eq('submitted_at', expected.submittedAt)
        .select('shop_id');
      if (error) fail('rejectFssai', error);
      return (data ?? []).length > 0;
    },
    async numberApprovedForAnotherShop(shopId, fssaiNumber) {
      const { data, error } = await db
        .from('fssai_checks')
        .select('shop_id')
        .eq('fssai_number', fssaiNumber)
        .eq('status', 'approved')
        .neq('shop_id', shopId)
        .limit(1);
      if (error) fail('findApprovedFssaiNumber', error);
      return (data ?? []).length > 0;
    },
    async signedCertificateUrl(path) {
      const { data, error } = await db.storage.from(FSSAI_CERTIFICATE_BUCKET).createSignedUrl(path, 60);
      if (error) fail('signedCertificateUrl', error);
      return data.signedUrl;
    },
    now: () => new Date(),
  };
}

export function createReminderDeps(): ReminderDeps {
  const { db } = adminClient();
  return {
    async listApproved() {
      const { data, error } = await db
        .from('fssai_checks')
        .select('shop_id, fssai_number, valid_till, reminders_sent, shops!inner(slug, config, active)')
        .eq('status', 'approved')
        .eq('shops.active', true);
      if (error) fail('listApprovedFssai', error);
      type Row = Pick<CheckRow, 'shop_id' | 'fssai_number' | 'valid_till' | 'reminders_sent'> & {
        shops: { slug: string; config: unknown };
      };
      return ((data ?? []) as unknown as Row[])
        .filter((r) => r.valid_till)
        .map((r) => ({
          shopId: r.shop_id,
          shopSlug: r.shops.slug,
          shopName: shopName(r.shops.config) || r.shops.slug,
          fssaiNumber: r.fssai_number,
          validTill: r.valid_till as string,
          remindersSent: r.reminders_sent ?? [],
        }));
    },
    async ownerEmails(shopId) {
      const { data, error } = await db.from('staff').select('user_id').eq('shop_id', shopId).eq('role', 'owner');
      if (error) fail('listOwners', error);
      const emails: string[] = [];
      for (const { user_id } of (data ?? []) as { user_id: string }[]) {
        const user = await db.auth.admin.getUserById(user_id);
        const email = user.data.user?.email;
        if (email && user.data.user?.email_confirmed_at) emails.push(email);
      }
      return emails;
    },
    sendEmail: reminderSenderFromEnv(),
    async markSent(shopId, validTill, sent) {
      const { error } = await db
        .from('fssai_checks')
        .update({ reminders_sent: sent })
        .eq('shop_id', shopId)
        .eq('valid_till', validTill)
        .eq('status', 'approved');
      if (error) fail('markFssaiReminders', error);
    },
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? '',
    now: () => new Date(),
  };
}
