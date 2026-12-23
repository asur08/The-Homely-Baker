// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

import { FssaiCard, statusLine } from "@/components/kitchen/FssaiCard";
import { FssaiAdminView } from "@/components/admin/FssaiAdminView";
import { FssaiBadge } from "@/components/site/FssaiBadge";
import { DemoFssaiBadge } from "@/components/site/DemoFssaiBadge";
import { config } from "@/tenants/eroor-demo/config";

const NUMBER = "21326000000001";
const NEXT_YEAR = new Date().getUTCFullYear() + 1;
const VALID_TILL = `${NEXT_YEAR}-03-31`;

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe("FSSAI in practice mode, from kitchen to shop page", () => {
  const send = async (number: string, tick = true) => {
    fireEvent.change(await screen.findByLabelText("FSSAI number (14 digits)"), {
      target: { value: number },
    });
    if (tick) fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Send for checking" }));
  };

  it("checks a matching number at once and shows the badge, with no certificate", async () => {
    const shop = { ...config, fssai: "" };
    render(<FssaiCard shop={shop} />);
    await screen.findByLabelText("FSSAI number (14 digits)");
    fireEvent.click(screen.getByRole("button", { name: "Send for checking" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/14 digits/);

    await send("2 1326 0000 00001", false);
    expect((await screen.findByRole("alert")).textContent).toMatch(/tick the box/);
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Send for checking" }));
    expect((await screen.findByTestId("fssai-status")).textContent).toMatch(
      /Checked automatically/,
    );
    cleanup();

    render(<DemoFssaiBadge slug={shop.slug} />);
    const badge = await screen.findByTestId("fssai-badge");
    expect(badge.textContent).toMatch("FSSAI number checked");
    expect(badge.textContent).not.toMatch(/Valid till/);
    expect(badge.textContent).toMatch(shop.name);
  });

  it("sends a number in another name to the admin, who sees why and approves", async () => {
    const shop = { ...config, fssai: "" };
    render(<FssaiCard shop={shop} />);
    await send("21326000002222");
    const status = await screen.findByTestId("fssai-status");
    expect(status.textContent).toMatch(/check it by hand/);
    expect(status.textContent).not.toMatch(/Someone Else/);
    cleanup();

    render(<FssaiAdminView initialRows={null} />);
    expect(await screen.findByText("21326000002222", { exact: false })).toBeTruthy();
    const result = screen.getByTestId("fssai-auto-result");
    expect(result.textContent).toMatch(/found a difference/);
    expect(result.textContent).toMatch(/Practice Someone Else/);
    fireEvent.change(screen.getByLabelText("Name on the FSSAI record"), {
      target: { value: "Asha" },
    });
    fireEvent.change(screen.getByLabelText("Valid till (empty if none)"), {
      target: { value: VALID_TILL },
    });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(
      await screen.findByText(/Asha · valid till Mar \d{4} · approved by hand/),
    ).toBeTruthy();
    cleanup();

    render(<DemoFssaiBadge slug={shop.slug} />);
    const badge = await screen.findByTestId("fssai-badge");
    expect(badge.textContent).toMatch(
      `FSSAI number checked · Valid till Mar ${NEXT_YEAR}`,
    );
    expect(badge.textContent).toMatch("Asha");
    expect(badge.textContent).not.toMatch(/food safety/i);
  });

  it("shows no badge before approval", async () => {
    render(<DemoFssaiBadge slug="nobody" />);
    await waitFor(() => expect(screen.queryByTestId("fssai-badge")).toBeNull());
  });
});

describe("badge and status wording", () => {
  it("says what was checked and when", () => {
    render(
      <FssaiBadge
        badge={{
          fssaiNumber: NUMBER,
          nameOnRecord: "Asha",
          validTill: "2028-03-31",
          checkedAt: "2026-12-16T06:30:00Z",
        }}
      />,
    );
    const badge = screen.getByTestId("fssai-badge");
    expect(badge.textContent).toMatch(
      "FSSAI number checked · Valid till Mar 2028",
    );
    expect(badge.textContent).toMatch("Checked 16 Dec 2026");
  });

  it("tells the baker when their checked number has ended", () => {
    const check = {
      fssaiNumber: NUMBER,
      status: "approved" as const,
      hasCertificate: true,
      submittedAt: "x",
      validTill: "2026-12-01",
    };
    expect(statusLine(check, "2026-12-16")).toMatch(/ran out on 1 Dec 2026/);
    expect(
      statusLine(
        { ...check, status: "rejected", rejectReason: "Blurry photo" },
        "2026-12-16",
      ),
    ).toMatch(/Blurry photo/);
  });
});
