import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { FSSAI_CERTIFICATE_BUCKET, type FssaiStatus } from '@/lib/fssai';
import type { FssaiAdminDeps, FssaiBakerDeps, StoredFssaiCheck } from '@/lib/server/fssai';
import type { ReminderDeps } from '@/lib/server/fssai-reminders';
import { reminderSenderFromEnv } from '@/lib/server/fssai-reminders';
import { adminClient } from '@/lib/server/supabase-admin';

// Service-role access to fssai_checks and the private certificates bucket. Every caller checks
// who is asking first (shop staff, or a platform admin) before using these.

interface CheckRow {
  shop_id: string;
  fssai_number: string;
  certificate_path: string | null;
  status: FssaiStatus;
  name_on_record: string | null;
  valid_till: string | null;
  checked_at: string | null;
  reject_reason: string | null;
  submitted_at: string;
  reminders_sent: number[] | null;
}

function fail(what: string, error: { message: string }): never {
  throw new Error(`${what} failed: ${error.message}`);
}

export function checkFromRow(row: CheckRow): StoredFssaiCheck {
  return {
    fssaiNumber: row.fssai_number,
    status: row.status,
    hasCertificate: Boolean(row.certificate_path),
    ...(row.certificate_path ? { certificatePath: row.certificate_path } : {}),
    ...(row.name_on_record ? { nameOnRecord: row.name_on_record } : {}),
    ...(row.valid_till ? { validTill: row.valid_till } : {}),
    ...(row.checked_at ? { checkedAt: row.checked_at } : {}),
    ...(row.reject_reason ? { rejectReason: row.reject_reason } : {}),
    submittedAt: row.submitted_at,
  };
}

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
        status: 'pending',
        name_on_record: null,
        valid_till: null,
        checked_at: null,
        checked_by: null,
        reject_reason: null,
        submitted_at: input.submittedAt,
        reminders_sent: [],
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
    async approve(shopId, input) {
      const { error } = await db
        .from('fssai_checks')
        .update({
          status: 'approved',
          name_on_record: input.nameOnRecord,
          valid_till: input.validTill,
          checked_at: input.checkedAt,
          checked_by: input.checkedBy,
          reject_reason: null,
          ...(input.resetReminders ? { reminders_sent: [] } : {}),
        })
        .eq('shop_id', shopId);
      if (error) fail('approveFssai', error);
    },
    async reject(shopId, input) {
      const { error } = await db
        .from('fssai_checks')
        .update({
          status: 'rejected',
          reject_reason: input.reason,
          checked_at: input.checkedAt,
          checked_by: input.checkedBy,
          name_on_record: null,
          valid_till: null,
          reminders_sent: [],
        })
        .eq('shop_id', shopId);
      if (error) fail('rejectFssai', error);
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
