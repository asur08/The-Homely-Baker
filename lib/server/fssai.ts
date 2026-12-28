import { z } from 'zod';
import { BRAND_NAME } from '@/lib/brand';
import {
  CERTIFICATE_MAX_BYTES,
  CERTIFICATE_TYPES,
  certificatePath,
  isCertificatePathOf,
  pinCodeError,
  fssaiNumberError,
  normalizeFssaiNumber,
  validTillError,
  type CertificateType,
  type FssaiAdminRow,
  type FssaiAutoOutcome,
  type FssaiCheck,
} from '@/lib/fssai';
import type { FssaiRecord } from '@/lib/fssai-match';
import {
  isAutoCheckDue,
  notifyAdmins,
  RECHECK_DAYS,
  runAutoCheck,
  SERVICE_OFF_REASON,
  type AutoCheckDeps,
} from '@/lib/server/fssai-auto';
import { toIstDateString } from '@/lib/lead-time';
import { parseInput, unknownShop, type HandlerResult } from '@/lib/server/handler-utils';

// Kept on the server side so the shop page's FSSAI badge does not load the checking library (plan D2).
const FssaiNumberSchema = z
  .string()
  .transform(normalizeFssaiNumber)
  .refine((v) => fssaiNumberError(v) === null, { message: 'Please check the FSSAI number: 14 digits, starting with 1 or 2.' });

/** A stored check, as the server sees it (with the private file's path and the automatic check's state). */
export interface StoredFssaiCheck extends FssaiCheck {
  certificatePath?: string;
  reviewReason?: string;
  autoOutcome?: FssaiAutoOutcome;
  autoRecord?: FssaiRecord;
  autoProvider?: string;
  autoAttempts?: number;
  nextCheckAt?: string;
}

export interface FssaiBakerDeps extends AutoCheckDeps {
  /** shops.id for this slug (active or not), or null. */
  getShopId(slug: string): Promise<string | null>;
  /** True when the signed-in user works at this shop. */
  isStaff(slug: string): Promise<boolean>;
  getCheck(shopId: string): Promise<StoredFssaiCheck | null>;
  /** A one-time link to upload one file to the private certificates bucket. */
  createCertificateUpload(path: string): Promise<{ uploadUrl: string }>;
  certificateExists(path: string): Promise<boolean>;
  /** Saves the number (and file, if any) as a new check (clears any earlier result). */
  saveSubmission(
    shopId: string,
    input: {
      fssaiNumber: string;
      certificatePath: string | null;
      pinCode: string | null;
      consentAt: string;
      submittedAt: string;
      status: 'pending' | 'checking';
      /** Shown to the admin: why this one waits for a person. */
      reviewReason?: string;
    },
  ): Promise<void>;
  /** Best effort: removes a certificate that a newer one replaced. */
  removeCertificate(path: string): Promise<void>;
}

const forbidden = (): HandlerResult => ({
  status: 403,
  body: { code: 'forbidden', message: 'Only the shop can manage its FSSAI details.' },
});

/** The baker's view: never the storage path, nor what the admin sees about the automatic check. */
export function publicCheck(stored: StoredFssaiCheck | null): FssaiCheck | null {
  if (!stored) return null;
  const {
    certificatePath: _path,
    reviewReason: _reason,
    autoOutcome: _outcome,
    autoRecord: _record,
    autoProvider: _provider,
    autoAttempts: _attempts,
    nextCheckAt: _next,
    ...view
  } = stored;
  return view;
}

async function staffShopId(deps: FssaiBakerDeps, slug: string): Promise<string | HandlerResult> {
  const shopId = await deps.getShopId(slug);
  if (!shopId) return unknownShop();
  if (!(await deps.isStaff(slug))) return forbidden();
  return shopId;
}

/** GET: the shop's own check (staff only). A check still waiting on the service is retried when due. */
export async function handleFssaiStatus(deps: FssaiBakerDeps, slug: string): Promise<HandlerResult> {
  const shopId = await staffShopId(deps, slug);
  if (typeof shopId !== 'string') return shopId;
  let check = await deps.getCheck(shopId);
  // A waiting number is tried when due; one that no service ever looked at, once a service is set up.
  if (
    check &&
    check.status !== 'approved' &&
    isAutoCheckDue(check, deps.now()) &&
    (check.status === 'checking' || deps.verifier)
  ) {
    await runAutoCheck(deps, shopId, check);
    check = await deps.getCheck(shopId);
  }
  return { status: 200, body: { check: publicCheck(check) } };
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
  /** Optional since the automatic check: extra proof for the admin. */
  certificatePath: z.string().min(1).max(200).optional(),
  pinCode: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || pinCodeError(v) === null, { message: 'A PIN code has 6 digits.' }),
  consent: z.literal(true, { error: 'Please tick the box so we can check your number on FSSAI’s record.' }),
});

/**
 * POST: send the number (and certificate, if any) for checking (staff only). With a check
 * service set up, the number is looked up at once and a match is approved on the spot.
 */
export async function handleFssaiSubmit(deps: FssaiBakerDeps, slug: string, body: unknown): Promise<HandlerResult> {
  const parsed = parseInput(SubmitSchema, body);
  if (!parsed.ok) return parsed.result;
  const shopId = await staffShopId(deps, slug);
  if (typeof shopId !== 'string') return shopId;

  const { fssaiNumber, certificatePath: newPath } = parsed.data;
  if (newPath && (!isCertificatePathOf(shopId, newPath) || !(await deps.certificateExists(newPath)))) {
    return {
      status: 422,
      body: { code: 'certificate_missing', message: 'We could not find the uploaded certificate. Please add it again.' },
    };
  }

  // One FSSAI number, one shop: say so at once instead of leaving the baker waiting.
  if (await deps.numberUsedByAnotherShop?.(shopId, fssaiNumber)) {
    return {
      status: 409,
      body: {
        code: 'number_in_use',
        message:
          `This FSSAI number is already used by another shop on ${BRAND_NAME}. If it is yours, please use “Report a problem” and we will sort it out.`,
      },
    };
  }

  const before = await deps.getCheck(shopId);
  const now = deps.now().toISOString();
  const path = newPath ?? before?.certificatePath ?? null;
  // A number an admin sent back goes back to the admin, never to the automatic check, and the
  // admin sees why it was sent back (audit finding 6).
  const sentBack = before?.status === 'rejected' && before.fssaiNumber === fssaiNumber;
  const reviewReason = sentBack
    ? `Sent in again after an admin sent it back${before?.rejectReason ? `: “${before.rejectReason}”` : '.'}`
    : deps.verifier
      ? undefined
      : SERVICE_OFF_REASON;
  // Loud in the logs: without a service every number waits for a person (Dec 27: a wrong setting).
  if (!deps.verifier) console.error('[fssai] automatic checking is off: FSSAI_VERIFY_PROVIDER or its key is missing or wrong');
  await deps.saveSubmission(shopId, {
    fssaiNumber,
    certificatePath: path,
    pinCode: parsed.data.pinCode ? parsed.data.pinCode.replace(/\s/g, '') : null,
    consentAt: now,
    submittedAt: now,
    status: deps.verifier && !sentBack ? 'checking' : 'pending',
    ...(reviewReason ? { reviewReason } : {}),
  });
  if (before?.certificatePath && path !== before.certificatePath) {
    await deps.removeCertificate(before.certificatePath).catch(() => undefined);
  }

  let check = await deps.getCheck(shopId);
  if (check && deps.verifier && !sentBack) {
    await runAutoCheck(deps, shopId, check);
    check = await deps.getCheck(shopId);
  } else if (reviewReason) {
    await notifyAdmins(deps, shopId, fssaiNumber, reviewReason);
  }
  return { status: 200, body: { check: publicCheck(check) } };
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export interface FssaiAdminDeps {
  listChecks(): Promise<(FssaiAdminRow & { certificatePath?: string })[]>;
  getCheck(shopId: string): Promise<StoredFssaiCheck | null>;
  approve(
    shopId: string,
    input: {
      nameOnRecord: string;
      validTill: string | null;
      checkedAt: string;
      checkedBy: string;
      resetReminders: boolean;
      nextCheckAt: string;
    },
    /** The submission the admin looked at: nothing is changed when the stored one differs. */
    expected: { fssaiNumber: string; submittedAt: string },
  ): Promise<boolean>;
  reject(
    shopId: string,
    input: { reason: string; checkedAt: string; checkedBy: string },
    expected: { fssaiNumber: string; submittedAt: string },
  ): Promise<boolean>;
  /** True when another shop already has this number approved. */
  numberApprovedForAnotherShop?(shopId: string, fssaiNumber: string): Promise<boolean>;
  /** A short-lived link to view a private certificate. */
  signedCertificateUrl(path: string): Promise<string>;
  now(): Date;
}

/** What the admin was looking at, so a decision never lands on a newer submission (findings 29, 40). */
const ReviewedFields = {
  fssaiNumber: z.string().trim().min(1).max(20),
  submittedAt: z.string().trim().min(1).max(40),
};

const DecisionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('approve'),
    nameOnRecord: z.string().trim().min(1, 'Enter the name on the FSSAI record.').max(200),
    validTill: z.string().trim(),
    ...ReviewedFields,
  }),
  z.object({
    action: z.literal('reject'),
    reason: z.string().trim().min(1, 'Say what the baker should fix.').max(300),
    ...ReviewedFields,
  }),
]);

const changedSinceLoaded = (): HandlerResult => ({
  status: 409,
  body: {
    code: 'changed',
    message: 'The baker sent a new number since you opened this. Please reload and check it again.',
  },
});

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

  const expected = { fssaiNumber: parsed.data.fssaiNumber, submittedAt: parsed.data.submittedAt };
  if (current.fssaiNumber !== expected.fssaiNumber || current.submittedAt !== expected.submittedAt) {
    return changedSinceLoaded();
  }

  const now = deps.now();
  const checkedAt = now.toISOString();
  if (parsed.data.action === 'reject') {
    const saved = await deps.reject(shopId, { reason: parsed.data.reason, checkedAt, checkedBy: adminUserId }, expected);
    return saved ? { status: 200, body: { ok: true } } : changedSinceLoaded();
  }

  if (await deps.numberApprovedForAnotherShop?.(shopId, current.fssaiNumber)) {
    return {
      status: 409,
      body: { code: 'number_in_use', message: 'Another shop already has this FSSAI number approved.' },
    };
  }

  // Registrations issued from April 2026 never end, so the date may be left empty.
  const validTill = parsed.data.validTill || null;
  const dateError = validTill ? validTillError(validTill, toIstDateString(now)) : null;
  if (dateError) return { status: 400, body: { code: 'bad_request', message: dateError } };
  const saved = await deps.approve(
    shopId,
    {
      nameOnRecord: parsed.data.nameOnRecord,
      validTill,
      checkedAt,
      checkedBy: adminUserId,
      resetReminders: (current.validTill ?? null) !== validTill,
      nextCheckAt: new Date(now.getTime() + RECHECK_DAYS * 86_400_000).toISOString(),
    },
    expected,
  );
  return saved ? { status: 200, body: { ok: true } } : changedSinceLoaded();
}

/** GET certificate: a 60-second link for the admin to view the file. */
export async function handleCertificateLink(deps: FssaiAdminDeps, shopId: string): Promise<HandlerResult> {
  if (!UUID_RE.test(shopId)) return { status: 404, body: { code: 'not_found' } };
  const current = await deps.getCheck(shopId);
  if (!current?.certificatePath) return { status: 404, body: { code: 'not_found' } };
  return { status: 200, body: { url: await deps.signedCertificateUrl(current.certificatePath) } };
}
