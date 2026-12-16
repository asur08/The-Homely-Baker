import type { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, withRole } from "./db/pglite-harness";

// Migration 0013: FSSAI checks. Bakers can read only their own row and cannot write it;
// the public sees an approved, unexpired number only through get_fssai_badge.
const OWNER_A = "00000000-0000-4000-8000-0000000000aa";
const OWNER_B = "00000000-0000-4000-8000-0000000000bb";
const NUMBER = "21326000000001";

describe("migration 0013: FSSAI checks", () => {
  let db: PGlite;
  let shopA: string;
  let shopB: string;

  async function setCheck(
    shop: string,
    status: string,
    validTill: string | null,
  ) {
    await db.query(`delete from fssai_checks where shop_id = $1`, [shop]);
    await db.query(
      `insert into fssai_checks (shop_id, fssai_number, certificate_path, status, name_on_record, valid_till, checked_at, reject_reason)
       values ($1, $2, 'shops/x/y.pdf', $3, $4, $5, $6, $7)`,
      [
        shop,
        NUMBER,
        status,
        status === "approved" ? "Asha" : null,
        validTill,
        status === "approved" ? "2026-12-16T06:30:00Z" : null,
        status === "rejected" ? "Name does not match" : null,
      ],
    );
  }

  const badge = (slug: string) =>
    withRole(
      db,
      "anon",
      null,
      async (tx) =>
        (await tx.query("select * from get_fssai_badge($1)", [slug])).rows,
    );

  beforeAll(async () => {
    db = await createTestDb();
    const shops = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy) values ('shop-a', '{}', '{}'), ('shop-b', '{}', '{}') returning id, slug`,
    );
    shopA = shops.rows.find((r) => r.slug === "shop-a")!.id;
    shopB = shops.rows.find((r) => r.slug === "shop-b")!.id;
    await db.query(
      `insert into staff (shop_id, user_id) values ($1, $2), ($3, $4)`,
      [shopA, OWNER_A, shopB, OWNER_B],
    );
  }, 30_000);

  afterAll(() => db?.close());

  it("rejects numbers that are not 14 digits starting with 1 or 2", async () => {
    await expect(
      db.query(
        `insert into fssai_checks (shop_id, fssai_number, certificate_path) values ($1, '31326000000001', 'p')`,
        [shopA],
      ),
    ).rejects.toThrow();
    await expect(
      db.query(
        `insert into fssai_checks (shop_id, fssai_number, certificate_path, status) values ($1, $2, 'p', 'approved')`,
        [shopA, NUMBER],
      ),
    ).rejects.toThrow(); // approved needs a name, date and check time
  });

  it("hides the table from the public and from other bakers", async () => {
    await setCheck(shopA, "pending", null);
    await expect(
      withRole(db, "anon", null, (tx) =>
        tx.query("select * from fssai_checks"),
      ),
    ).rejects.toThrow();
    const own = await withRole(
      db,
      "authenticated",
      OWNER_A,
      async (tx) => (await tx.query("select shop_id from fssai_checks")).rows,
    );
    expect(own).toEqual([{ shop_id: shopA }]);
    const other = await withRole(
      db,
      "authenticated",
      OWNER_B,
      async (tx) => (await tx.query("select shop_id from fssai_checks")).rows,
    );
    expect(other).toEqual([]);
  });

  it("does not let a baker approve their own number", async () => {
    await expect(
      withRole(db, "authenticated", OWNER_A, (tx) =>
        tx.query(
          `update fssai_checks set status = 'approved', name_on_record = 'x', valid_till = '2030-01-01', checked_at = now()`,
        ),
      ),
    ).rejects.toThrow();
    await expect(
      withRole(db, "authenticated", OWNER_B, (tx) =>
        tx.query(
          `insert into fssai_checks (shop_id, fssai_number, certificate_path) values ($1, $2, 'p')`,
          [shopB, NUMBER],
        ),
      ),
    ).rejects.toThrow();
  });

  it("shows the badge only for an approved number that has not ended", async () => {
    await setCheck(shopA, "pending", null);
    expect(await badge("shop-a")).toEqual([]);
    await setCheck(shopA, "rejected", null);
    expect(await badge("shop-a")).toEqual([]);
    await setCheck(shopA, "approved", "2099-03-31");
    expect(await badge("shop-a")).toEqual([
      {
        fssai_number: NUMBER,
        name_on_record: "Asha",
        valid_till: new Date("2099-03-31T00:00:00Z"),
        checked_at: expect.any(Date),
      },
    ]);
    await setCheck(shopA, "approved", "2020-01-01");
    expect(await badge("shop-a")).toEqual([]);
  });

  it("hides the badge of a closed shop", async () => {
    await setCheck(shopB, "approved", "2099-03-31");
    expect(await badge("shop-b")).toHaveLength(1);
    await db.query(`update shops set active = false where id = $1`, [shopB]);
    expect(await badge("shop-b")).toEqual([]);
    await db.query(`update shops set active = true where id = $1`, [shopB]);
  });

  it("keeps certificates in a private 5 MB bucket", async () => {
    const r = await db.query<{
      public: boolean;
      file_size_limit: number;
      allowed_mime_types: string[];
    }>(
      `select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'fssai-certificates'`,
    );
    expect(r.rows[0]).toEqual({
      public: false,
      file_size_limit: 5242880,
      allowed_mime_types: [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/webp",
      ],
    });
  });

  it("can run twice without failing", async () => {
    const sql = await readFile(
      "supabase/migrations/0013_fssai_checks.sql",
      "utf8",
    );
    await expect(db.exec(sql)).resolves.toBeDefined();
  });
});
