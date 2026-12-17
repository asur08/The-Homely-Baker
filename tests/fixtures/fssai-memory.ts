import { vi } from "vitest";
import type { BakerFacts } from "@/lib/fssai-match";
import type { FssaiVerifier } from "@/lib/fssai-practice";
import type { FssaiBakerDeps, StoredFssaiCheck } from "@/lib/server/fssai";
import type { AutoUpdate } from "@/lib/server/fssai-auto";
import { autoUpdateColumns } from "@/lib/server/fssai-auto-supabase";
import { checkFromRow } from "@/lib/server/fssai-rows";

// An in-memory fssai_checks row for handler tests. It uses the real column mapping of the
// Supabase adapter, so a test that passes here also checks what the adapter writes.

type Row = Parameters<typeof checkFromRow>[0];

export function rowFromCheck(shopId: string, check: StoredFssaiCheck): Row {
  return {
    shop_id: shopId,
    fssai_number: check.fssaiNumber,
    certificate_path: check.certificatePath ?? null,
    status: check.status,
    name_on_record: check.nameOnRecord ?? null,
    valid_till: check.validTill ?? null,
    checked_at: check.checkedAt ?? null,
    reject_reason: check.rejectReason ?? null,
    submitted_at: check.submittedAt,
    reminders_sent: [],
    check_source: check.source ?? null,
    pin_code: check.pinCode ?? null,
    auto_provider: check.autoProvider ?? null,
    auto_outcome: check.autoOutcome ?? null,
    auto_record: check.autoRecord ?? null,
    review_reason: check.reviewReason ?? null,
    auto_attempts: check.autoAttempts ?? 0,
    next_check_at: check.nextCheckAt ?? null,
  };
}

export interface MemoryFssai {
  deps: FssaiBakerDeps;
  current(): StoredFssaiCheck | null;
  updates: AutoUpdate[];
}

export function memoryFssai(options: {
  shopId: string;
  slug?: string;
  stored?: StoredFssaiCheck | null;
  verifier?: FssaiVerifier | null;
  facts?: Omit<BakerFacts, "pinCode">;
  now: () => Date;
  over?: Partial<FssaiBakerDeps>;
}): MemoryFssai {
  const { shopId, now } = options;
  let row: Row | null = options.stored ? rowFromCheck(shopId, options.stored) : null;
  const updates: AutoUpdate[] = [];
  const deps: FssaiBakerDeps = {
    getShopId: vi.fn(async (slug: string) =>
      slug === (options.slug ?? "asha-bakes") ? shopId : null,
    ),
    isStaff: vi.fn(async () => true),
    getCheck: vi.fn(async () => (row ? checkFromRow(row) : null)),
    createCertificateUpload: vi.fn(async (path: string) => ({
      uploadUrl: `https://storage.test/${path}`,
    })),
    certificateExists: vi.fn(async () => true),
    saveSubmission: vi.fn(async (_id, input) => {
      row = {
        ...rowFromCheck(shopId, {
          fssaiNumber: input.fssaiNumber,
          status: input.status,
          hasCertificate: Boolean(input.certificatePath),
          submittedAt: input.submittedAt,
          ...(input.certificatePath
            ? { certificatePath: input.certificatePath }
            : {}),
          ...(input.pinCode ? { pinCode: input.pinCode } : {}),
        }),
      };
    }),
    removeCertificate: vi.fn(async () => {}),
    verifier: options.verifier ?? null,
    bakerFacts: vi.fn(async () => options.facts ?? { names: ["Asha Bakes"] }),
    applyAutoUpdate: vi.fn(async (_id: string, update: AutoUpdate) => {
      updates.push(update);
      if (row) row = { ...row, ...(autoUpdateColumns(update) as Partial<Row>) };
    }),
    now,
    ...options.over,
  };
  return { deps, current: () => (row ? checkFromRow(row) : null), updates };
}
