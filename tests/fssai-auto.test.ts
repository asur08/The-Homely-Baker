import { describe, expect, it, vi } from "vitest";
import { practiceVerifier, VerifierUnavailableError } from "@/lib/fssai-practice";
import { handleFssaiStatus, handleFssaiSubmit, type StoredFssaiCheck } from "@/lib/server/fssai";
import {
  decideAutoUpdate,
  isAutoCheckDue,
  neverLookedUp,
  NUMBER_IN_USE_REASON,
  runDueChecks,
  SERVICE_OFF_REASON,
  type DueDeps,
} from "@/lib/server/fssai-auto";
import { memoryFssai } from "./fixtures/fssai-memory";

const SHOP_ID = "7e57ab1e-0000-4000-8000-000000000001";
const NOW = new Date("2026-12-17T06:30:00Z"); // 12:00 IST
const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);
const facts = { names: ["Asha's Bakes", "Asha Mathew"], area: "Kakkanad" };
const number = (end: string) => `2132600000${end}`;

function shop(stored: StoredFssaiCheck | null = null, clock = () => NOW) {
  return memoryFssai({ shopId: SHOP_ID, stored, verifier: practiceVerifier, facts, now: () => clock() });
}

const submit = (deps: ReturnType<typeof shop>["deps"], end: string, extra = {}) =>
  handleFssaiSubmit(deps, "asha-bakes", { fssaiNumber: number(end), consent: true, ...extra });

describe("submitting a number with the check service on", () => {
  it("approves a matching number on the spot, with no certificate", async () => {
    const s = shop();
    const r = await submit(s.deps, "1234");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({
      check: { status: "approved", source: "auto", nameOnRecord: "Asha's Bakes" },
    });
    expect(s.current()).toMatchObject({
      autoOutcome: "match",
      autoProvider: "practice",
      nextCheckAt: "2027-03-17T06:30:00.000Z",
    });
  });

  it("needs the consent tick", async () => {
    const r = await handleFssaiSubmit(shop().deps, "asha-bakes", { fssaiNumber: number("1234") });
    expect(r.status).toBe(400);
  });

  it("sends a mismatch to the admin, and the baker never sees why", async () => {
    for (const end of ["0000", "1111", "2222"]) {
      const s = shop();
      const r = await submit(s.deps, end);
      expect((r.body as { check: StoredFssaiCheck }).check.status).toBe("pending");
      expect(JSON.stringify(r.body)).not.toMatch(/reviewReason|autoRecord|Someone Else/);
      expect(s.current()?.reviewReason).toBeTruthy();
    }
  });

  it("approves a matching name outside Kochi, and keeps the PIN for the admin", async () => {
    const s = shop();
    await submit(s.deps, "3333", { pinCode: "682 030" });
    expect(s.current()).toMatchObject({ status: "approved", pinCode: "682030" });
    const bad = await submit(shop().deps, "1234", { pinCode: "12345" });
    expect(bad.status).toBe(400);
  });

  it("keeps trying while the service is down, then hands it to the admin after a day", async () => {
    let clock = NOW;
    const s = shop(null, () => clock);
    await submit(s.deps, "9999");
    expect(s.current()).toMatchObject({ status: "checking", autoAttempts: 1 });
    expect((await handleFssaiStatus(s.deps, "asha-bakes")).body).toMatchObject({
      check: { status: "checking" },
    });
    expect(s.updates).toHaveLength(1); // not due yet: no second lookup
    clock = later(16);
    await handleFssaiStatus(s.deps, "asha-bakes");
    expect(s.current()?.autoAttempts).toBe(2);
    clock = later(24 * 60);
    await handleFssaiStatus(s.deps, "asha-bakes");
    expect(s.current()).toMatchObject({ status: "pending", autoOutcome: "error" });
  });

  it("works as before when no service is set up", async () => {
    const s = memoryFssai({ shopId: SHOP_ID, now: () => NOW });
    const r = await handleFssaiSubmit(s.deps, "asha-bakes", { fssaiNumber: number("1234"), consent: true });
    expect(r.body).toMatchObject({ check: { status: "pending" } });
    expect(s.updates).toHaveLength(0);
  });
});

describe("rechecks of approved numbers", () => {
  const approved: StoredFssaiCheck = {
    fssaiNumber: number("1234"),
    status: "approved",
    hasCertificate: true,
    submittedAt: "2026-09-01T00:00:00.000Z",
    nameOnRecord: "Asha (typed by admin)",
    validTill: "2028-03-31",
    checkedAt: "2026-09-01T00:00:00.000Z",
    source: "manual",
  };

  it("are due 90 days after the last check", () => {
    expect(isAutoCheckDue(approved, NOW)).toBe(true);
    expect(isAutoCheckDue({ ...approved, nextCheckAt: later(60).toISOString() }, NOW)).toBe(false);
    expect(isAutoCheckDue({ ...approved, status: "pending", reviewReason: "Sent in again after an admin sent it back." }, NOW)).toBe(false);
  });

  it("keep the admin's approval and date when the record is still active", () => {
    const u = decideAutoUpdate(approved, "practice", { record: { name: "Someone Else", status: "active" } }, facts, NOW);
    expect(u).toMatchObject({
      kind: "approved",
      nameOnRecord: "Asha (typed by admin)",
      validTill: "2028-03-31",
      markAuto: false,
    });
  });

  it("take the badge away only when the number stopped being active", () => {
    const u = decideAutoUpdate(approved, "practice", { record: { name: "Asha Mathew", status: "cancelled" } }, facts, NOW);
    expect(u).toMatchObject({ kind: "review", outcome: "mismatch" });
    expect(decideAutoUpdate(approved, "practice", { record: null }, facts, NOW)).toMatchObject({
      kind: "review",
      outcome: "not_found",
    });
  });

  it("never take the badge away because the service is down", () => {
    expect(decideAutoUpdate(approved, "practice", { unavailable: true }, facts, NOW)).toEqual({
      kind: "recheck_later",
      nextCheckAt: "2026-12-18T06:30:00.000Z",
    });
  });
});

describe("the daily job", () => {
  it("retries waiting numbers and rechecks due ones, and survives a bad row", async () => {
    const waiting = { ...shop({ fssaiNumber: number("1234"), status: "checking", hasCertificate: false, submittedAt: NOW.toISOString() }) };
    const applied: string[] = [];
    const deps: DueDeps = {
      verifier: practiceVerifier,
      bakerFacts: vi.fn(async () => facts),
      applyAutoUpdate: vi.fn(async (shopId, update) => {
        if (shopId === "broken") throw new Error("db down");
        applied.push(`${shopId}:${update.kind}`);
      }),
      now: () => NOW,
      listDue: vi.fn(async () => [
        { shopId: "a", check: waiting.current()! },
        { shopId: "b", check: { ...waiting.current()!, fssaiNumber: number("9999") } },
        { shopId: "broken", check: waiting.current()! },
        { shopId: "c", check: { ...waiting.current()!, status: "pending" as const, reviewReason: NUMBER_IN_USE_REASON } },
      ]),
    };
    expect(await runDueChecks(deps)).toEqual({ looked: 3, approved: 1, review: 0, retry: 1 });
    expect(applied).toEqual(["a:approved", "b:retry"]);
  });

  it("leaves approved numbers alone when no service is set up", async () => {
    const lookup = vi.fn(async () => {
      throw new VerifierUnavailableError("x");
    });
    const deps: DueDeps = {
      verifier: null,
      bakerFacts: vi.fn(async () => facts),
      applyAutoUpdate: vi.fn(async () => {}),
      now: () => NOW,
      listDue: vi.fn(async () => [
        {
          shopId: "a",
          check: { fssaiNumber: "1", status: "approved" as const, hasCertificate: true, submittedAt: "x", checkedAt: "2026-01-01T00:00:00Z" },
        },
      ]),
    };
    expect(await runDueChecks(deps)).toMatchObject({ looked: 0 });
    expect(deps.applyAutoUpdate).not.toHaveBeenCalled();
    expect(lookup).not.toHaveBeenCalled();
  });
});

describe("when automatic checking is off (Dec 27: a wrong setting on the live site)", () => {
  const off = (stored: StoredFssaiCheck | null = null) =>
    memoryFssai({ shopId: SHOP_ID, stored, verifier: null, facts, now: () => NOW, over: { notifyReview: vi.fn(async () => {}) } });

  it("says why the number waits, and emails the admins", async () => {
    const s = off();
    const r = await submit(s.deps, "1234");
    expect((r.body as { check: StoredFssaiCheck }).check.status).toBe("pending");
    expect(JSON.stringify(r.body)).not.toMatch(/reviewReason/);
    expect(s.deps.saveSubmission).toHaveBeenCalledWith(SHOP_ID, expect.objectContaining({ status: "pending", reviewReason: SERVICE_OFF_REASON }));
    expect(s.deps.notifyReview).toHaveBeenCalledWith(SHOP_ID, number("1234"), SERVICE_OFF_REASON);
  });

  it("looks the number up on its own once checking is back on", async () => {
    // As stored on Dec 27: pending, no reason, never looked at.
    const stored = { fssaiNumber: number("1234"), status: "pending" as const, hasCertificate: false, submittedAt: NOW.toISOString() };
    expect(isAutoCheckDue(stored, NOW)).toBe(true);
    const still = off(stored);
    await handleFssaiStatus(still.deps, "asha-bakes");
    expect(still.updates).toEqual([]); // still off: nothing to do
    const back = shop(stored);
    const r = await handleFssaiStatus(back.deps, "asha-bakes");
    expect(r.body).toMatchObject({ check: { status: "approved", source: "auto" } });
  });

  it("leaves numbers the admin sent back, or that another shop uses, with the admin", () => {
    const base = { fssaiNumber: number("1234"), status: "pending" as const, hasCertificate: false, submittedAt: NOW.toISOString() };
    expect(neverLookedUp({ ...base, reviewReason: "Sent in again after an admin sent it back." })).toBe(false);
    expect(neverLookedUp({ ...base, reviewReason: NUMBER_IN_USE_REASON })).toBe(false);
    expect(neverLookedUp({ ...base, autoProvider: "verifico", autoOutcome: "mismatch", reviewReason: "x" })).toBe(false);
    expect(neverLookedUp({ ...base, reviewReason: SERVICE_OFF_REASON, autoOutcome: "error" })).toBe(true);
  });

  it("the daily job skips never-checked numbers while checking is off", async () => {
    const stored = { fssaiNumber: number("1234"), status: "pending" as const, hasCertificate: false, submittedAt: NOW.toISOString() };
    const deps: DueDeps = {
      verifier: null,
      bakerFacts: vi.fn(async () => facts),
      applyAutoUpdate: vi.fn(async () => {}),
      now: () => NOW,
      listDue: vi.fn(async () => [{ shopId: "a", check: stored }]),
    };
    expect(await runDueChecks(deps)).toMatchObject({ looked: 0 });
    expect(await runDueChecks({ ...deps, verifier: practiceVerifier })).toMatchObject({ looked: 1, approved: 1 });
  });

  it("emails the admins when a lookup sends a number to them, and a failed email changes nothing", async () => {
    const notifyReview = vi.fn(async () => {
      throw new Error("email down");
    });
    const s = memoryFssai({ shopId: SHOP_ID, verifier: practiceVerifier, facts, now: () => NOW, over: { notifyReview } });
    const r = await submit(s.deps, "0000");
    expect(r.status).toBe(200);
    expect(s.current()?.status).toBe("pending");
    expect(notifyReview).toHaveBeenCalledTimes(1);
  });
});
