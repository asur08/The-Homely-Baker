import { describe, expect, it, vi } from "vitest";
import {
  badgeLine,
  certificatePath,
  dueReminder,
  fssaiKind,
  fssaiNumberError,
  isBadgeCurrent,
  isCertificatePathOf,
  isPlatformAdminEmail,
  markReminderSent,
  validTillError,
} from "@/lib/fssai";
import {
  handleCertificateLink,
  handleFssaiDecision,
  handleFssaiStatus,
  handleFssaiSubmit,
  handleFssaiUploadTicket,
  type FssaiAdminDeps,
  type FssaiBakerDeps,
  type StoredFssaiCheck,
} from "@/lib/server/fssai";
import {
  reminderEmail,
  reminderSenderFromEnv,
  runFssaiReminders,
  type ReminderDeps,
} from "@/lib/server/fssai-reminders";
import { memoryFssai } from "./fixtures/fssai-memory";
import { SERVICE_OFF_REASON } from "@/lib/server/fssai-auto";

const SHOP_ID = "7e57ab1e-0000-4000-8000-000000000001";
const OTHER_SHOP = "7e57ab1e-0000-4000-8000-000000000002";
const FILE_ID = "0b0b0b0b-0000-4000-8000-00000000000b";
const NUMBER = "21326000000001";
const NOW = new Date("2026-12-16T06:30:00Z"); // 12:00 IST

describe("FSSAI number rules", () => {
  it("accepts 14 digits starting with 1 or 2, spaces allowed", () => {
    expect(fssaiNumberError("2 1326 0000 00001")).toBeNull();
    expect(fssaiNumberError("11234567890123")).toBeNull();
    expect(fssaiNumberError("123")).toMatch(/14 digits/);
    expect(fssaiNumberError("31234567890123")).toMatch(/starts with 1/);
  });

  it("names the kind by its first digit", () => {
    expect(fssaiKind("11234567890123")).toBe("Licence");
    expect(fssaiKind(NUMBER)).toBe("Basic registration");
  });

  it("keeps the badge through its valid-till date and hides it the day after", () => {
    expect(isBadgeCurrent("2026-12-16", "2026-12-16")).toBe(true);
    expect(isBadgeCurrent("2026-12-15", "2026-12-16")).toBe(false);
    expect(isBadgeCurrent(undefined, "2026-12-16")).toBe(false);
  });

  it("checks the valid-till date the admin types", () => {
    expect(validTillError("2028-03-31", "2026-12-16")).toBeNull();
    expect(validTillError("2026-12-15", "2026-12-16")).toMatch(/passed/);
    expect(validTillError("2026-02-30", "2026-12-16")).toMatch(
      /does not exist/,
    );
    expect(validTillError("2040-01-01", "2026-12-16")).toMatch(/too far/);
    expect(validTillError("31/03/2028", "2026-12-16")).toMatch(/valid-till/);
  });

  it("writes the badge line in plain words", () => {
    expect(
      badgeLine({
        fssaiNumber: NUMBER,
        nameOnRecord: "Asha",
        validTill: "2028-03-31",
        checkedAt: "2026-12-16T06:30:00Z",
      }),
    ).toBe("FSSAI number checked · Valid till Mar 2028 · Checked 16 Dec 2026");
  });

  it("only accepts this shop's own certificate paths", () => {
    const path = certificatePath(SHOP_ID, FILE_ID, "application/pdf");
    expect(path).toBe(`shops/${SHOP_ID}/${FILE_ID}.pdf`);
    expect(isCertificatePathOf(SHOP_ID, path)).toBe(true);
    expect(isCertificatePathOf(OTHER_SHOP, path)).toBe(false);
    expect(
      isCertificatePathOf(
        SHOP_ID,
        `shops/${SHOP_ID}/../${OTHER_SHOP}/${FILE_ID}.pdf`,
      ),
    ).toBe(false);
  });

  it("knows admins only from PLATFORM_ADMIN_EMAILS, ignoring case", () => {
    const env = {
      PLATFORM_ADMIN_EMAILS: " Admin@Example.com, other@example.com ",
    };
    expect(isPlatformAdminEmail("admin@example.com", env)).toBe(true);
    expect(isPlatformAdminEmail("someone@example.com", env)).toBe(false);
    expect(isPlatformAdminEmail(undefined, env)).toBe(false);
    expect(isPlatformAdminEmail("admin@example.com", {})).toBe(false);
  });
});

describe("expiry reminders", () => {
  it("sends the most urgent unsent reminder only once", () => {
    expect(dueReminder("2027-02-14", "2026-12-16", [])).toBe(60);
    expect(dueReminder("2027-02-15", "2026-12-16", [])).toBeNull(); // 61 days left
    expect(dueReminder("2027-01-05", "2026-12-16", [])).toBe(30); // approved late: one mail, not two
    expect(dueReminder("2027-01-05", "2026-12-16", [60, 30])).toBeNull();
    expect(dueReminder("2026-12-20", "2026-12-16", [60, 30])).toBe(7);
    expect(dueReminder("2026-12-15", "2026-12-16", [])).toBeNull(); // already ended
    expect(markReminderSent(30, [])).toEqual([60, 30]);
  });

  const candidate = {
    shopId: SHOP_ID,
    shopName: "Asha Bakes",
    shopSlug: "asha-bakes",
    fssaiNumber: NUMBER,
    validTill: "2027-01-10",
    remindersSent: [60],
  };

  function deps(over: Partial<ReminderDeps> = {}): ReminderDeps {
    return {
      listApproved: vi.fn(async () => [
        candidate,
        { ...candidate, shopId: OTHER_SHOP, validTill: "2028-01-01" },
      ]),
      ownerEmails: vi.fn(async () => ["baker@example.com"]),
      sendEmail: vi.fn(async () => {}),
      markSent: vi.fn(async () => {}),
      siteUrl: "https://example.com/",
      now: () => NOW,
      ...over,
    };
  }

  it("emails the owner and records what was sent", async () => {
    const d = deps();
    const summary = await runFssaiReminders(d, "Test Brand");
    expect(summary).toEqual({
      due: 1,
      sent: 1,
      failed: 0,
      notConfigured: false,
    });
    expect(d.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: ["baker@example.com"],
        subject: "Your FSSAI registration ends on 10 Jan 2027",
      }),
    );
    expect(d.markSent).toHaveBeenCalledWith(SHOP_ID, "2027-01-10", [60, 30]);
  });

  it("counts but sends nothing when no email service is set up", async () => {
    const d = deps({ sendEmail: null });
    expect(await runFssaiReminders(d, "Test Brand")).toEqual({
      due: 1,
      sent: 0,
      failed: 0,
      notConfigured: true,
    });
    expect(d.markSent).not.toHaveBeenCalled();
  });

  it("keeps going when one email fails", async () => {
    const d = deps({
      sendEmail: vi.fn(async () => Promise.reject(new Error("down"))),
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await runFssaiReminders(d, "Test Brand")).toMatchObject({
      sent: 0,
      failed: 1,
    });
    expect(d.markSent).not.toHaveBeenCalled();
  });

  it("links the kitchen in the email", () => {
    const mail = reminderEmail(
      candidate,
      30,
      "https://example.com/",
      "Test Brand",
    );
    expect(mail.text).toContain("https://example.com/s/asha-bakes/kitchen");
    expect(mail.text).toContain("about 30 days away");
  });

  it("uses Resend only when both settings are present", async () => {
    expect(reminderSenderFromEnv({ RESEND_API_KEY: "k" })).toBeNull();
    const fetchFn = vi.fn(async () => new Response("{}", { status: 200 }));
    const send = reminderSenderFromEnv(
      { RESEND_API_KEY: "k", FSSAI_REMINDER_FROM: "from@example.com" },
      fetchFn,
    );
    await send!({ to: ["a@example.com"], subject: "s", text: "t" });
    expect(fetchFn).toHaveBeenCalledWith(
      "https://api.resend.com/emails",
      expect.objectContaining({ method: "POST" }),
    );
  });
});

function bakerDeps(
  over: Partial<FssaiBakerDeps> = {},
  stored: StoredFssaiCheck | null = null,
): FssaiBakerDeps {
  return memoryFssai({ shopId: SHOP_ID, stored, now: () => NOW, over }).deps;
}

describe("baker routes", () => {
  const path = certificatePath(SHOP_ID, FILE_ID, "image/jpeg");

  it("refuses anyone who is not staff of the shop", async () => {
    const d = bakerDeps({ isStaff: vi.fn(async () => false) });
    expect((await handleFssaiStatus(d, "asha-bakes")).status).toBe(403);
    expect(
      (
        await handleFssaiUploadTicket(d, "asha-bakes", {
          contentType: "application/pdf",
          size: 1000,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await handleFssaiSubmit(d, "asha-bakes", {
          fssaiNumber: NUMBER,
          certificatePath: path,
          consent: true,
        })
      ).status,
    ).toBe(403);
    expect(d.saveSubmission).not.toHaveBeenCalled();
  });

  it("never shows the baker the storage path", async () => {
    const d = bakerDeps(
      {},
      {
        fssaiNumber: NUMBER,
        status: "pending",
        hasCertificate: true,
        submittedAt: "x",
        certificatePath: path,
      },
    );
    const r = await handleFssaiStatus(d, "asha-bakes");
    expect(r.status).toBe(200);
    expect(JSON.stringify(r.body)).not.toContain("shops/");
  });

  it("hands out an upload link inside the shop folder, for allowed files only", async () => {
    const d = bakerDeps();
    const ok = await handleFssaiUploadTicket(d, "asha-bakes", {
      contentType: "application/pdf",
      size: 1000,
    });
    expect(ok.status).toBe(201);
    expect((ok.body as { upload: { path: string } }).upload.path).toMatch(
      new RegExp(`^shops/${SHOP_ID}/.+\\.pdf$`),
    );
    expect(
      (
        await handleFssaiUploadTicket(d, "asha-bakes", {
          contentType: "text/html",
          size: 10,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await handleFssaiUploadTicket(d, "asha-bakes", {
          contentType: "image/png",
          size: 6 * 1024 * 1024,
        })
      ).status,
    ).toBe(400);
  });

  it("saves a good number as waiting for a check and removes the replaced file", async () => {
    const old = certificatePath(
      SHOP_ID,
      "0c0c0c0c-0000-4000-8000-00000000000c",
      "image/png",
    );
    const d = bakerDeps(
      {},
      {
        fssaiNumber: NUMBER,
        status: "approved",
        hasCertificate: true,
        submittedAt: "x",
        certificatePath: old,
      },
    );
    const r = await handleFssaiSubmit(d, "asha-bakes", {
      fssaiNumber: "2 1326 0000 00001",
      certificatePath: path,
      consent: true,
    });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({
      check: { status: "pending", fssaiNumber: NUMBER },
    });
    expect(d.saveSubmission).toHaveBeenCalledWith(SHOP_ID, {
      fssaiNumber: NUMBER,
      certificatePath: path,
      pinCode: null,
      consentAt: NOW.toISOString(),
      submittedAt: NOW.toISOString(),
      status: "pending",
      reviewReason: SERVICE_OFF_REASON,
    });
    expect(d.removeCertificate).toHaveBeenCalledWith(old);
  });

  it("rejects a bad number, another shop's file, or a file that never arrived", async () => {
    const d = bakerDeps();
    expect(
      (
        await handleFssaiSubmit(d, "asha-bakes", {
          fssaiNumber: "123",
          certificatePath: path,
          consent: true,
        })
      ).status,
    ).toBe(400);
    const theirs = certificatePath(OTHER_SHOP, FILE_ID, "image/jpeg");
    expect(
      (
        await handleFssaiSubmit(d, "asha-bakes", {
          fssaiNumber: NUMBER,
          certificatePath: theirs,
          consent: true,
        })
      ).status,
    ).toBe(422);
    const missing = bakerDeps({ certificateExists: vi.fn(async () => false) });
    expect(
      (
        await handleFssaiSubmit(missing, "asha-bakes", {
          fssaiNumber: NUMBER,
          certificatePath: path,
          consent: true,
        })
      ).status,
    ).toBe(422);
    expect(d.saveSubmission).not.toHaveBeenCalled();
  });

  it("404s an unknown shop", async () => {
    expect((await handleFssaiStatus(bakerDeps(), "nobody")).status).toBe(404);
  });
});

const REVIEWED = { fssaiNumber: NUMBER, submittedAt: "x" };

describe("admin routes", () => {
  const pending: StoredFssaiCheck = {
    fssaiNumber: NUMBER,
    status: "pending",
    hasCertificate: true,
    submittedAt: "x",
    certificatePath: certificatePath(SHOP_ID, FILE_ID, "application/pdf"),
  };
  const adminDeps = (
    current: StoredFssaiCheck | null = pending,
  ): FssaiAdminDeps => ({
    listChecks: vi.fn(async () => []),
    getCheck: vi.fn(async () => current),
    approve: vi.fn(async () => true),
    reject: vi.fn(async () => true),
    signedCertificateUrl: vi.fn(async () => "https://storage.test/signed"),
    now: () => NOW,
  });

  it("approves with the name and valid-till date and starts reminders afresh", async () => {
    const d = adminDeps();
    const r = await handleFssaiDecision(d, "admin-1", SHOP_ID, {
      action: "approve",
      nameOnRecord: " Asha ",
      validTill: "2028-03-31",
      ...REVIEWED,
    });
    expect(r.status).toBe(200);
    expect(d.approve).toHaveBeenCalledWith(SHOP_ID, {
      nameOnRecord: "Asha",
      validTill: "2028-03-31",
      checkedAt: NOW.toISOString(),
      checkedBy: "admin-1",
      resetReminders: true,
      nextCheckAt: "2027-03-16T06:30:00.000Z",
    }, REVIEWED);
  });

  it("refuses a past date and an empty reason", async () => {
    const d = adminDeps();
    expect(
      (
        await handleFssaiDecision(d, "a", SHOP_ID, {
          action: "approve",
          nameOnRecord: "A",
          validTill: "2026-01-01",
          ...REVIEWED,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await handleFssaiDecision(d, "a", SHOP_ID, {
          action: "reject",
          reason: " ",
          ...REVIEWED,
        })
      ).status,
    ).toBe(400);
    expect(d.approve).not.toHaveBeenCalled();
    expect(d.reject).not.toHaveBeenCalled();
  });

  it("sends back with a reason", async () => {
    const d = adminDeps();
    expect(
      (
        await handleFssaiDecision(d, "a", SHOP_ID, {
          action: "reject",
          reason: "Name does not match",
          ...REVIEWED,
        })
      ).status,
    ).toBe(200);
    expect(d.reject).toHaveBeenCalledWith(
      SHOP_ID,
      expect.objectContaining({ reason: "Name does not match" }),
      REVIEWED,
    );
  });

  it("404s an unknown shop and gives a short-lived certificate link", async () => {
    expect(
      (
        await handleFssaiDecision(adminDeps(null), "a", SHOP_ID, {
          action: "reject",
          reason: "x",
          ...REVIEWED,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await handleFssaiDecision(adminDeps(), "a", "not-a-uuid", {
          action: "reject",
          reason: "x",
          ...REVIEWED,
        })
      ).status,
    ).toBe(404);
    expect(await handleCertificateLink(adminDeps(), SHOP_ID)).toEqual({
      status: 200,
      body: { url: "https://storage.test/signed" },
    });
  });
});
