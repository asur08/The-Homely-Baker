import { z } from 'zod';
import {
  CERTIFICATE_MAX_BYTES,
  CERTIFICATE_TYPES,
  certificatePath,
  FssaiNumberSchema,
  isCertificatePathOf,
  validTillError,
  type CertificateType,
  type FssaiAdminRow,
  type FssaiCheck,
} from '@/lib/fssai';
import { toIstDateString } from '@/lib/lead-time';
import { parseInput, unknownShop, type HandlerResult } from '@/lib/server/handler-utils';

/** A stored check, as the server sees it (with the private file's path). */
export interface StoredFssaiCheck extends FssaiCheck {
  certificatePath?: string;
}

export interface FssaiBakerDeps {
  /** shops.id for this slug (active or not), or null. */
  getShopId(slug: string): Promise<string | null>;
  /** True when the signed-in user works at this shop. */
  isStaff(slug: string): Promise<boolean>;
  getCheck(shopId: string): Promise<StoredFssaiCheck | null>;
  /** A one-time link to upload one file to the private certificates bucket. */
  createCertificateUpload(path: string): Promise<{ uploadUrl: string }>;
  certificateExists(path: string): Promise<boolean>;
  /** Saves the number and file as a new check waiting for review (clears any earlier result). */
  saveSubmission(shopId: string, input: { fssaiNumber: string; certificatePath: string; submittedAt: string }): Promise<void>;
  /** Best effort: removes a certificate that a newer one replaced. */
  removeCertificate(path: string): Promise<void>;
  now(): Date;
}

const forbidden = (): HandlerResult => ({
  status: 403,
  body: { code: 'forbidden', message: 'Only the shop can manage its FSSAI details.' },
});

/** The baker's view: never the storage path. */
export function publicCheck(stored: StoredFssaiCheck | null): FssaiCheck | null {
  if (!stored) return null;
  const view: StoredFssaiCheck = { ...stored };
  delete view.certificatePath;
  return view;
}

async function staffShopId(deps: FssaiBakerDeps, slug: string): Promise<string | HandlerResult> {
  const shopId = await deps.getShopId(slug);
  if (!shopId) return unknownShop();
  if (!(await deps.isStaff(slug))) return forbidden();
  return shopId;
}

/** GET: the shop's own check (staff only). */
export async function handleFssaiStatus(deps: FssaiBakerDeps, slug: string): Promise<HandlerResult> {
  const shopId = await staffShopId(deps, slug);
  if (typeof shopId !== 'string') return shopId;
  return { status: 200, body: { check: publicCheck(await deps.getCheck(shopId)) } };
}

const UploadSchema = z.object({
  contentType: z.enum(Object.keys(CERTIFICATE_TYPES) as [CertificateType, ...CertificateType[]], {
    error: 'Please choose a PDF, JPG, PNG or WebP file.',
  }),
  size: z.number().int().positive().max(CERTIFICATE_MAX_BYTES, 'The certificate must be 5 MB or smaller.'),
});

/** POST upload: a one-time link to put the certificate in the private bucket (staff only). */
export async function handleFssaiUploadTicket(deps: FssaiBakerDeps, slug: string, body: unknown): Promise<HandlerResult> {
  const parsed = parseInput(UploadSchema, body);
  if (!parsed.ok) return parsed.result;
  const shopId = await staffShopId(deps, slug);
  if (typeof shopId !== 'string') return shopId;
  const path = certificatePath(shopId, globalThis.crypto.randomUUID(), parsed.data.contentType);
  const { uploadUrl } = await deps.createCertificateUpload(path);
  return { status: 201, body: { upload: { uploadUrl, path } } };
}

const SubmitSchema = z.object({
  fssaiNumber: FssaiNumberSchema,
  certificatePath: z.string().min(1).max(200),
});

/** POST: send the number and the uploaded certificate for checking (staff only). */
export async function handleFssaiSubmit(deps: FssaiBakerDeps, slug: string, body: unknown): Promise<HandlerResult> {
  const parsed = parseInput(SubmitSchema, body);
  if (!parsed.ok) return parsed.result;
  const shopId = await staffShopId(deps, slug);
  if (typeof shopId !== 'string') return shopId;

  const { fssaiNumber, certificatePath: path } = parsed.data;
  if (!isCertificatePathOf(shopId, path) || !(await deps.certificateExists(path))) {
    return {
      status: 422,
      body: { code: 'certificate_missing', message: 'We could not find the uploaded certificate. Please add it again.' },
    };
  }

  const before = await deps.getCheck(shopId);
  const submittedAt = deps.now().toISOString();
  await deps.saveSubmission(shopId, { fssaiNumber, certificatePath: path, submittedAt });
  if (before?.certificatePath && before.certificatePath !== path) {
    await deps.removeCertificate(before.certificatePath).catch(() => undefined);
  }
  const check: FssaiCheck = { fssaiNumber, status: 'pending', hasCertificate: true, submittedAt };
  return { status: 200, body: { check } };
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export interface FssaiAdminDeps {
  listChecks(): Promise<(FssaiAdminRow & { certificatePath?: string })[]>;
  getCheck(shopId: string): Promise<StoredFssaiCheck | null>;
  approve(
    shopId: string,
    input: { nameOnRecord: string; validTill: string; checkedAt: string; checkedBy: string; resetReminders: boolean },
  ): Promise<void>;
  reject(shopId: string, input: { reason: string; checkedAt: string; checkedBy: string }): Promise<void>;
  /** A short-lived link to view a private certificate. */
  signedCertificateUrl(path: string): Promise<string>;
  now(): Date;
}

const DecisionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('approve'),
    nameOnRecord: z.string().trim().min(1, 'Enter the name on the FSSAI record.').max(200),
    validTill: z.string().trim(),
  }),
  z.object({
    action: z.literal('reject'),
    reason: z.string().trim().min(1, 'Say what the baker should fix.').max(300),
  }),
]);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** POST: approve (with name and valid-till date from FoSCoS) or send back with a reason. */
export async function handleFssaiDecision(
  deps: FssaiAdminDeps,
  adminUserId: string,
  shopId: string,
  body: unknown,
): Promise<HandlerResult> {
  if (!UUID_RE.test(shopId)) return { status: 404, body: { code: 'not_found' } };
  const parsed = parseInput(DecisionSchema, body);
  if (!parsed.ok) return parsed.result;
  const current = await deps.getCheck(shopId);
  if (!current) return { status: 404, body: { code: 'not_found', message: 'This shop has not sent an FSSAI number.' } };

  const now = deps.now();
  const checkedAt = now.toISOString();
  if (parsed.data.action === 'reject') {
    await deps.reject(shopId, { reason: parsed.data.reason, checkedAt, checkedBy: adminUserId });
    return { status: 200, body: { ok: true } };
  }

  const dateError = validTillError(parsed.data.validTill, toIstDateString(now));
  if (dateError) return { status: 400, body: { code: 'bad_request', message: dateError } };
  await deps.approve(shopId, {
    nameOnRecord: parsed.data.nameOnRecord,
    validTill: parsed.data.validTill,
    checkedAt,
    checkedBy: adminUserId,
    resetReminders: current.validTill !== parsed.data.validTill,
  });
  return { status: 200, body: { ok: true } };
}

/** GET certificate: a 60-second link for the admin to view the file. */
export async function handleCertificateLink(deps: FssaiAdminDeps, shopId: string): Promise<HandlerResult> {
  if (!UUID_RE.test(shopId)) return { status: 404, body: { code: 'not_found' } };
  const current = await deps.getCheck(shopId);
  if (!current?.certificatePath) return { status: 404, body: { code: 'not_found' } };
  return { status: 200, body: { url: await deps.signedCertificateUrl(current.certificatePath) } };
}
