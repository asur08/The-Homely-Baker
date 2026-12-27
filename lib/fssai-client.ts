import {
  CERTIFICATE_MAX_BYTES,
  CERTIFICATE_TYPES,
  fssaiNumberError,
  normalizeFssaiNumber,
  pinCodeError,
  validTillError,
  type FssaiAdminRow,
  type FssaiBadgeInfo,
  type FssaiCheck,
} from '@/lib/fssai';
import type { BakerFacts } from '@/lib/fssai-match';
import { practiceCheck } from '@/lib/fssai-practice-check';
import { toIstDateString } from '@/lib/lead-time';
import { isLiveMode } from '@/lib/repo';
import { readStorage, writeStorage } from '@/lib/repo/demo-storage';

// Browser side of FSSAI checks. Live mode talks to our server routes (the file goes straight to
// the private bucket with a one-time link). Practice (demo) mode keeps everything in this browser,
// so the whole flow can be tried without accounts: no file leaves the device there.

/** What the baker sends: the number, their consent to the check, and optionally a PIN code and certificate. */
export interface FssaiSubmission {
  fssaiNumber: string;
  pinCode?: string;
  consent: boolean;
  file?: File | null;
}

export interface FssaiBakerClient {
  getCheck(slug: string): Promise<FssaiCheck | null>;
  submit(slug: string, input: FssaiSubmission): Promise<FssaiCheck>;
}

/** Checks the form before sending; null when it can go. */
export function submissionError(input: FssaiSubmission): string | null {
  return (
    fssaiNumberError(input.fssaiNumber) ??
    pinCodeError(input.pinCode ?? '') ??
    (input.file ? certificateFileError(input.file) : null) ??
    (input.consent ? null : 'Please tick the box so we can check your number on FSSAI’s record.')
  );
}

/** The number and sending time the admin saw. */
export interface ReviewedSubmission {
  fssaiNumber: string;
  submittedAt: string;
}

export interface FssaiAdminClient {
  listChecks(): Promise<FssaiAdminRow[]>;
  certificateUrl(shopId: string): Promise<string | null>;
  /**
   * validTill '' = the record shows no end date. `reviewed` is the submission the admin looked
   * at; the server refuses if it changed since.
   */
  approve(shopId: string, input: { nameOnRecord: string; validTill: string }, reviewed: ReviewedSubmission): Promise<void>;
  reject(shopId: string, reason: string, reviewed: ReviewedSubmission): Promise<void>;
}

/** Checks a chosen certificate file before any upload. */
export function certificateFileError(file: Pick<File, 'type' | 'size'>): string | null {
  if (!(file.type in CERTIFICATE_TYPES)) return 'Please choose a PDF, JPG, PNG or WebP file.';
  if (file.size > CERTIFICATE_MAX_BYTES) return 'The certificate must be 5 MB or smaller.';
  if (file.size === 0) return 'That file is empty. Please choose the certificate again.';
  return null;
}

async function jsonOrThrow<T>(response: Response, fallback: string): Promise<T> {
  const data = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!response.ok || !data) throw new Error(data?.message ?? fallback);
  return data;
}

const liveBaker: FssaiBakerClient = {
  async getCheck(slug) {
    const r = await fetch(`/api/shops/${encodeURIComponent(slug)}/fssai`, { cache: 'no-store' });
    return (await jsonOrThrow<{ check: FssaiCheck | null }>(r, 'Could not load your FSSAI details.')).check;
  },
  async submit(slug, input) {
    const base = `/api/shops/${encodeURIComponent(slug)}/fssai`;
    let certificatePath: string | undefined;
    const file = input.file;
    if (file) {
      const ticketResponse = await fetch(`${base}/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentType: file.type, size: file.size }),
      });
      const { upload } = await jsonOrThrow<{ upload: { uploadUrl: string; path: string } }>(
        ticketResponse,
        'Could not upload the certificate. Please try again.',
      );
      const form = new FormData();
      form.append('cacheControl', '3600');
      form.append('', file);
      const put = await fetch(upload.uploadUrl, { method: 'PUT', headers: { 'x-upsert': 'false' }, body: form });
      if (!put.ok) throw new Error('Could not upload the certificate. Please check your connection and try again.');
      certificatePath = upload.path;
    }
    const r = await fetch(base, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fssaiNumber: normalizeFssaiNumber(input.fssaiNumber),
        ...(certificatePath ? { certificatePath } : {}),
        ...(input.pinCode?.trim() ? { pinCode: input.pinCode.trim() } : {}),
        consent: input.consent,
      }),
    });
    return (await jsonOrThrow<{ check: FssaiCheck }>(r, 'Could not send your FSSAI details.')).check;
  },
};

const liveAdmin: FssaiAdminClient = {
  async listChecks() {
    throw new Error('The admin list is loaded on the server in live mode.');
  },
  async certificateUrl(shopId) {
    const r = await fetch(`/api/admin/fssai/${encodeURIComponent(shopId)}/certificate`, { cache: 'no-store' });
    return (await jsonOrThrow<{ url: string }>(r, 'Could not open the certificate.')).url;
  },
  async approve(shopId, input, reviewed) {
    const r = await fetch(`/api/admin/fssai/${encodeURIComponent(shopId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'approve', ...input, ...reviewed }),
    });
    await jsonOrThrow(r, 'Could not save. Please try again.');
  },
  async reject(shopId, reason, reviewed) {
    const r = await fetch(`/api/admin/fssai/${encodeURIComponent(shopId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reject', reason, ...reviewed }),
    });
    await jsonOrThrow(r, 'Could not save. Please try again.');
  },
};

// ---------------------------------------------------------------------------
// Practice mode: this browser only.
// ---------------------------------------------------------------------------

export const DEMO_FSSAI_KEY = 'fssai-checks';
type DemoStore = Record<string, FssaiAdminRow>;

const readDemo = (): DemoStore => readStorage<DemoStore>(DEMO_FSSAI_KEY, {});
const writeDemo = (store: DemoStore) => writeStorage(DEMO_FSSAI_KEY, store);

/** Practice mode runs the practice check service and the real matching rules in this browser. */
function demoBaker(baker: (slug: string) => BakerFacts): FssaiBakerClient {
  return {
    async getCheck(slug) {
      const row = readDemo()[slug];
      if (!row) return null;
      const {
        shopId: _id,
        shopSlug: _slug,
        shopName: _name,
        reviewReason: _reason,
        autoOutcome: _outcome,
        autoRecord: _record,
        autoProvider: _provider,
        ...check
      } = row;
      return check;
    },
    async submit(slug, input) {
      const problem = submissionError(input);
      if (problem) throw new Error(problem);
      const facts = baker(slug);
      const now = new Date();
      const row: FssaiAdminRow = {
        fssaiNumber: normalizeFssaiNumber(input.fssaiNumber),
        status: 'checking',
        hasCertificate: Boolean(input.file) || Boolean(readDemo()[slug]?.hasCertificate),
        submittedAt: now.toISOString(),
        ...(input.pinCode?.trim() ? { pinCode: input.pinCode.trim() } : {}),
        shopId: slug,
        shopSlug: slug,
        shopName: facts.names[0] ?? slug,
      };
      const checked = await practiceCheck(row, facts, now);
      writeDemo({ ...readDemo(), [slug]: checked });
      return (await this.getCheck(slug)) as FssaiCheck;
    },
  };
}

const demoAdmin: FssaiAdminClient = {
  async listChecks() {
    return Object.values(readDemo()).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  },
  async certificateUrl() {
    return null;
  },
  async approve(shopId, { nameOnRecord, validTill }) {
    const store = readDemo();
    const row = store[shopId];
    if (!row) throw new Error('This shop has not sent an FSSAI number.');
    const dateError = validTill ? validTillError(validTill, toIstDateString(new Date())) : null;
    if (dateError) throw new Error(dateError);
    if (!nameOnRecord.trim()) throw new Error('Enter the name on the FSSAI record.');
    store[shopId] = {
      ...row,
      status: 'approved',
      source: 'manual',
      nameOnRecord: nameOnRecord.trim(),
      validTill: validTill || undefined,
      checkedAt: new Date().toISOString(),
      rejectReason: undefined,
      reviewReason: undefined,
    };
    writeDemo(store);
  },
  async reject(shopId, reason) {
    const store = readDemo();
    const row = store[shopId];
    if (!row) throw new Error('This shop has not sent an FSSAI number.');
    if (!reason.trim()) throw new Error('Say what the baker should fix.');
    store[shopId] = {
      ...row,
      status: 'rejected',
      rejectReason: reason.trim(),
      nameOnRecord: undefined,
      validTill: undefined,
      checkedAt: new Date().toISOString(),
    };
    writeDemo(store);
  },
};

/** The practice-mode badge for a shop, read from this browser (null when not approved or past its date). */
export function readDemoBadge(slug: string, today = toIstDateString(new Date())): FssaiBadgeInfo | null {
  const row = readDemo()[slug];
  if (!row || row.status !== 'approved' || !row.nameOnRecord || !row.checkedAt) return null;
  if (row.validTill && row.validTill < today) return null;
  return {
    fssaiNumber: row.fssaiNumber,
    nameOnRecord: row.nameOnRecord,
    ...(row.validTill ? { validTill: row.validTill } : {}),
    checkedAt: row.checkedAt,
  };
}

/** `baker` gives practice mode the shop's name and area, so its made-up record can match. */
export function getFssaiBakerClient(baker: (slug: string) => BakerFacts = (s) => ({ names: [s] })): FssaiBakerClient {
  return isLiveMode() ? liveBaker : demoBaker(baker);
}

export function getFssaiAdminClient(): FssaiAdminClient {
  return isLiveMode() ? liveAdmin : demoAdmin;
}
