import { describe, expect, it, vi } from "vitest";
import {
  matchRecord,
  namesMatch,
  placeMatches,
  type FssaiRecord,
} from "@/lib/fssai-match";
import {
  practiceVerifier,
  VerifierUnavailableError,
} from "@/lib/fssai-practice";
import {
  attestrVerifier,
  recordFromAttestr,
  statusFromText,
  verifierFromEnv,
} from "@/lib/server/fssai-verifiers";

const TODAY = "2026-12-17";
const asha: FssaiRecord = {
  name: "ASHA MATHEW",
  address: "12/345, Temple Road, Kakkanad, Ernakulam, Kerala",
  pinCode: "682030",
  status: "active",
  validTill: "2028-03-31",
};

describe("name matching", () => {
  it("matches the owner's own name, in any case or order", () => {
    expect(namesMatch("Asha Mathew", "ASHA MATHEW")).toBe(true);
    expect(namesMatch("Mathew Asha", "asha mathew")).toBe(true);
    expect(namesMatch("Asha K", "ASHA KURIAN")).toBe(true);
  });

  it("allows a one-letter spelling difference in a longer name", () => {
    expect(namesMatch("Asha Matthew", "ASHA MATHEW")).toBe(true);
  });

  it("matches a shop name without the bakery words or spacing", () => {
    expect(namesMatch("Asha's Bakes", "ASHA MATHEW")).toBe(true);
    expect(namesMatch("Sweet Tooth Cakes", "SWEETTOOTH")).toBe(true);
  });

  it("does not match on bakery words or a short name alone", () => {
    expect(namesMatch("Asha's Cakes", "Ravi Cakes")).toBe(false);
    expect(namesMatch("Al Bakery", "Al Noor Bakery")).toBe(false);
    expect(namesMatch("Ravi Kumar", "ASHA MATHEW")).toBe(false);
    expect(namesMatch("The Bakery", "ASHA")).toBe(false);
  });
});

describe("place matching", () => {
  it("needs the same PIN when both sides have one", () => {
    expect(placeMatches(asha, { names: [], pinCode: "682030" })).toBe(true);
    expect(placeMatches(asha, { names: [], pinCode: "682021" })).toBe(false);
  });

  it("otherwise accepts anywhere in Ernakulam or a 682/683 PIN", () => {
    expect(placeMatches(asha, { names: [] })).toBe(true);
    expect(
      placeMatches(
        { name: "x", status: "active", pinCode: "683101" },
        { names: [] },
      ),
    ).toBe(true);
    expect(
      placeMatches(
        { name: "x", status: "active", address: "Round North, Thrissur", pinCode: "680001" },
        { names: [] },
      ),
    ).toBe(false);
  });
});

describe("the decision", () => {
  const baker = { names: ["Asha's Bakes", "Asha Mathew"] };

  it("approves an active record in the owner's name and area", () => {
    expect(matchRecord(asha, baker, TODAY)).toMatchObject({
      approve: true,
      problems: [],
    });
  });

  it("sends anything else to the admin with a plain reason", () => {
    const expired = matchRecord({ ...asha, status: "expired" }, baker, TODAY);
    expect(expired.approve).toBe(false);
    expect(expired.problems[0]).toMatch(/expired/);
    const ranOut = matchRecord({ ...asha, validTill: "2026-12-01" }, baker, TODAY);
    expect(ranOut.problems[0]).toMatch(/ran out on 2026-12-01/);
    const other = matchRecord({ ...asha, name: "RAVI KUMAR" }, baker, TODAY);
    expect(other).toMatchObject({ approve: false, nameMatches: false });
    expect(other.problems[0]).toContain("RAVI KUMAR");
    const both = matchRecord({ ...asha, name: "RAVI KUMAR", status: "cancelled" }, baker, TODAY);
    expect(both.problems).toHaveLength(2);
  });

  it("approves a matching name anywhere, outside Kochi too", () => {
    const away = matchRecord(
      { ...asha, address: "Indiranagar, Bengaluru", pinCode: "560038", state: "Karnataka" },
      { ...baker, pinCode: "682030" },
      TODAY,
    );
    expect(away).toMatchObject({ approve: true, placeMatches: false, problems: [] });
  });

  it("approves a registration with no end date", () => {
    const { validTill: _none, ...forever } = asha;
    expect(matchRecord(forever, baker, TODAY).approve).toBe(true);
  });
});

describe("practice check service", () => {
  const facts = { names: ["Asha's Bakes"], area: "Kakkanad" };
  const look = (end: string) =>
    practiceVerifier.lookup(`2132600000${end}`, facts);

  it("gives every outcome by the last four digits", async () => {
    expect(matchRecord((await look("1234"))!, facts, TODAY).approve).toBe(true);
    expect(await look("0000")).toBeNull();
    expect((await look("1111"))!.status).toBe("expired");
    expect(matchRecord((await look("2222"))!, facts, TODAY).nameMatches).toBe(false);
    const thrissur = matchRecord((await look("3333"))!, facts, TODAY);
    expect(thrissur).toMatchObject({ approve: true, placeMatches: false });
    await expect(look("9999")).rejects.toBeInstanceOf(VerifierUnavailableError);
  });
});

describe("Attestr check service", () => {
  const answer = {
    valid: true,
    status: "License Issued",
    active: true,
    entity: "ASHA MATHEW",
    reg: "21326000000001",
    address: "Kakkanad, Ernakulam",
    zip: 682030,
    state: "Kerala",
  };

  it("reads its answer into our record", () => {
    expect(recordFromAttestr(answer)).toEqual({
      name: "ASHA MATHEW",
      address: "Kakkanad, Ernakulam",
      pinCode: "682030",
      state: "Kerala",
      status: "active",
      statusText: "License Issued",
    });
    expect(recordFromAttestr({ valid: false, message: "Not found" })).toBeNull();
    expect(statusFromText(false, "Expired")).toBe("expired");
    expect(statusFromText(false, "Cancelled")).toBe("cancelled");
    expect(statusFromText(undefined, "Under scrutiny")).toBe("unknown");
  });

  it("sends the number with the key and never treats an error as a fake number", async () => {
    const ok = vi.fn(async () => Response.json(answer));
    const record = await attestrVerifier("tok", ok).lookup("21326000000001", { names: [] });
    expect(record?.name).toBe("ASHA MATHEW");
    expect(ok).toHaveBeenCalledWith(
      "https://api.attestr.com/api/v1/public/checkx/fssai",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ reg: "21326000000001" }),
        headers: expect.objectContaining({ Authorization: "Basic tok" }),
      }),
    );
    const noCredit = vi.fn(async () => Response.json({ code: 4005 }, { status: 400 }));
    await expect(
      attestrVerifier("tok", noCredit).lookup("1", { names: [] }),
    ).rejects.toBeInstanceOf(VerifierUnavailableError);
    const down = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(
      attestrVerifier("tok", down).lookup("1", { names: [] }),
    ).rejects.toBeInstanceOf(VerifierUnavailableError);
  });
});

describe("choosing the service from settings", () => {
  it("is off unless set up, and never practice on the real site", () => {
    expect(verifierFromEnv({})).toBeNull();
    expect(verifierFromEnv({ FSSAI_VERIFY_PROVIDER: "attestr" })).toBeNull();
    expect(
      verifierFromEnv({ FSSAI_VERIFY_PROVIDER: "attestr", ATTESTR_AUTH_TOKEN: "t" })?.id,
    ).toBe("attestr");
    expect(verifierFromEnv({ FSSAI_VERIFY_PROVIDER: "practice" })?.id).toBe("practice");
    expect(
      verifierFromEnv({ FSSAI_VERIFY_PROVIDER: "practice", VERCEL_ENV: "production" }),
    ).toBeNull();
  });
});
