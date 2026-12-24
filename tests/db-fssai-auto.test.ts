import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AutoUpdate } from "@/lib/server/fssai-auto";
import { autoUpdateColumns } from "@/lib/server/fssai-auto-supabase";
import { checkFromRow } from "@/lib/server/fssai-rows";
import { createTestDb, withRole } from "./db/pglite-harness";

// Migration 0017: automatic FSSAI checks. Also writes every kind of automatic result with the
// adapter's own column mapping, so a mapping the database refuses fails here, not on the live site.
const NUMBER = "21326000000001";

describe("migration 0017: automatic FSSAI checks", () => {
  let db: PGlite;
  let shop: string;

  const reset = async (status = "checking") => {
    await db.query(`delete from fssai_checks where shop_id = $1`, [shop]);
    await db.query(
      `insert into fssai_checks (shop_id, fssai_number, status, pin_code, consent_at) values ($1, $2, $3, '682030', now())`,
      [shop, NUMBER, status],
    );
  };

  async function apply(update: AutoUpdate) {
    const cols = Object.entries(autoUpdateColumns(update));
    const sets = cols.map(([k], i) => `${k} = $${i + 2}${k === "auto_record" ? "::jsonb" : ""}`);
    const values = cols.map(([k, v]) => (k === "auto_record" && v !== null ? JSON.stringify(v) : v));
    await db.query(`update fssai_checks set ${sets.join(", ")} where shop_id = $1`, [shop, ...values]);
    const row = (await db.query(`select * from fssai_checks where shop_id = $1`, [shop])).rows[0];
    return checkFromRow(row as Parameters<typeof checkFromRow>[0]);
  }

  const badge = async () =>
    withRole(db, "anon", null, async (tx) => (await tx.query("select * from get_fssai_badge('shop-a')")).rows);

  beforeAll(async () => {
    db = await createTestDb();
    shop = (
      await db.query<{ id: string }>(`insert into shops (slug, config, copy) values ('shop-a', '{}', '{}') returning id`)
    ).rows[0].id;
  }, 30_000);

  afterAll(() => db?.close());

  it("keeps a number with no certificate while the service has not answered", async () => {
    await reset();
    const check = await apply({
      kind: "retry",
      provider: "practice",
      attempts: 2,
      nextCheckAt: "2026-12-17T06:45:00.000Z",
    });
    expect(check).toMatchObject({ status: "checking", hasCertificate: false, autoAttempts: 2, pinCode: "682030" });
    expect(await badge()).toHaveLength(0);
  });

  it("shows the badge for an automatic match with no end date", async () => {
    await reset();
    const check = await apply({
      kind: "approved",
      provider: "practice",
      record: { name: "ASHA MATHEW", status: "active", pinCode: "682030" },
      nameOnRecord: "ASHA MATHEW",
      validTill: null,
      checkedAt: "2026-12-17T06:30:00.000Z",
      nextCheckAt: "2027-03-17T06:30:00.000Z",
      markAuto: true,
    });
    expect(check).toMatchObject({ status: "approved", source: "auto", autoOutcome: "match" });
    expect(check.autoRecord?.name).toBe("ASHA MATHEW");
    expect(await badge()).toEqual([
      expect.objectContaining({ fssai_number: NUMBER, name_on_record: "ASHA MATHEW", valid_till: null }),
    ]);
  });

  it("takes the badge away when a recheck sends it to the admin", async () => {
    const check = await apply({
      kind: "review",
      provider: "practice",
      outcome: "mismatch",
      reason: "FSSAI's record shows this number as cancelled.",
      record: { name: "ASHA MATHEW", status: "cancelled" },
      checkedAt: "2027-03-17T06:30:00.000Z",
    });
    expect(check).toMatchObject({ status: "pending", reviewReason: expect.stringMatching(/cancelled/) });
    expect(check.nameOnRecord).toBeUndefined();
    expect(await badge()).toHaveLength(0);
  });

  it("refuses a bad PIN code, a made-up outcome and an approval with no name", async () => {
    await expect(
      db.query(`update fssai_checks set pin_code = '12345' where shop_id = $1`, [shop]),
    ).rejects.toThrow();
    await expect(
      db.query(`update fssai_checks set auto_outcome = 'maybe' where shop_id = $1`, [shop]),
    ).rejects.toThrow();
    await expect(
      db.query(`update fssai_checks set status = 'approved', checked_at = now() where shop_id = $1`, [shop]),
    ).rejects.toThrow();
  });
});
