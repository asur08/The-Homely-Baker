import { describe, expect, it, vi } from "vitest";
import { VerifierUnavailableError } from "@/lib/fssai-practice";
import { verifierFromEnv } from "@/lib/server/fssai-verifiers";
import {
  isoDate,
  recordFromVerifico,
  verificoVerifier,
} from "@/lib/server/fssai-verifico";

const URL = "https://api.theverifico.com/api/v1/verify/fssai";

const found = {
  success: true,
  verification_type: "fssai",
  verification_data: {
    fssai_number: "21326000000001",
    company_name: "ASHA MATHEW",
    full_name: "Asha Mathew",
    license_category_name: "Registration",
    issued_date: "2025-04-02",
    expiry_date: "02-04-2030",
    status_desc: "Active",
    license_active_flag: true,
    address: "12/3 Kakkanad, Ernakulam, Kerala 682030",
  },
};

describe("Verifico check service", () => {
  it("reads its answer into our record", () => {
    expect(recordFromVerifico(found)).toEqual({
      name: "ASHA MATHEW",
      address: "12/3 Kakkanad, Ernakulam, Kerala 682030",
      pinCode: "682030",
      status: "active",
      statusText: "Active",
      validTill: "2030-04-02",
    });
  });

  it("understands other ways of saying active, expired and no record", () => {
    const data = found.verification_data;
    const withData = (d: Record<string, unknown>) => ({ success: true, verification_data: { ...data, ...d } });
    expect(recordFromVerifico(withData({ license_active_flag: "Y" }))!.status).toBe("active");
    expect(recordFromVerifico(withData({ license_active_flag: undefined, status_desc: "ACTIVE" }))!.status).toBe("active");
    expect(recordFromVerifico(withData({ license_active_flag: false, status_desc: "EXPIRED" }))!.status).toBe("expired");
    expect(recordFromVerifico(withData({ license_active_flag: "N", status_desc: "Inactive" }))!.status).toBe("unknown");
    expect(recordFromVerifico(withData({ company_name: "", full_name: "Asha M" }))!.name).toBe("Asha M");
    expect(recordFromVerifico(withData({ expiry_date: null }))!.validTill).toBeUndefined();
    expect(recordFromVerifico({ success: true, verification_data: {} })).toBeNull();
    expect(recordFromVerifico({ success: false, message: "No record found" })).toBeNull();
  });

  it("reads the dates FSSAI uses", () => {
    expect(isoDate("2030-04-02")).toBe("2030-04-02");
    expect(isoDate("02-04-2030")).toBe("2030-04-02");
    expect(isoDate("02/04/2030")).toBe("2030-04-02");
    expect(isoDate("2030-04-02T00:00:00Z")).toBe("2030-04-02");
    expect(isoDate("soon")).toBeUndefined();
  });

  it("sends the number with the key", async () => {
    const ok = vi.fn(async () => Response.json(found));
    const record = await verificoVerifier("key", ok).lookup("21326000000001", { names: [] });
    expect(record?.name).toBe("ASHA MATHEW");
    expect(ok).toHaveBeenCalledWith(
      URL,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ fssai_number: "21326000000001", get_license_active_flag: true }),
        headers: expect.objectContaining({ "X-API-Key": "key" }),
      }),
    );
  });

  it("calls a number fake only when Verifico clearly says there is no record", async () => {
    const none = vi.fn(async () => Response.json({ success: false, message: "No record found for this FSSAI number" }, { status: 404 }));
    expect(await verificoVerifier("key", none).lookup("1", { names: [] })).toBeNull();

    const fails = [
      Response.json({ success: false, message: "Insufficient credits" }, { status: 402 }),
      Response.json({ success: false, message: "Invalid API key" }, { status: 401 }),
      Response.json({ success: false, message: "Too many requests" }, { status: 429 }),
      Response.json({ success: false, message: "Source not responding" }, { status: 200 }),
      new Response("Bad gateway", { status: 502 }),
    ];
    for (const answer of fails) {
      const fetchFn = vi.fn(async () => answer);
      await expect(verificoVerifier("key", fetchFn).lookup("1", { names: [] })).rejects.toBeInstanceOf(
        VerifierUnavailableError,
      );
    }
    const down = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(verificoVerifier("key", down).lookup("1", { names: [] })).rejects.toBeInstanceOf(
      VerifierUnavailableError,
    );
  });

  it("is chosen by settings, and only with a key", () => {
    expect(verifierFromEnv({ FSSAI_VERIFY_PROVIDER: "verifico" })).toBeNull();
    expect(verifierFromEnv({ FSSAI_VERIFY_PROVIDER: "verifico", VERIFICO_API_KEY: "k" })?.id).toBe("verifico");
  });
});
