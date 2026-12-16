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
  it("the baker sends, the admin approves, and the shop page shows the badge", async () => {
    const shop = { ...config, fssai: "" };
    render(<FssaiCard shop={shop} />);
    const numberBox = await screen.findByLabelText("FSSAI number (14 digits)");
    fireEvent.click(screen.getByRole("button", { name: "Send for checking" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/14 digits/);

    fireEvent.change(numberBox, { target: { value: "2 1326 0000 00001" } });
    const file = new File(["%PDF-1.4"], "cert.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(screen.getByLabelText(/Certificate/), {
      target: { files: [file] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send for checking" }));
    expect((await screen.findByTestId("fssai-status")).textContent).toMatch(
      /Sent for checking/,
    );
    cleanup();

    render(<FssaiAdminView initialRows={null} />);
    expect(await screen.findByText(NUMBER, { exact: false })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Name on the FSSAI record"), {
      target: { value: "Asha" },
    });
    fireEvent.change(screen.getByLabelText("Valid till"), {
      target: { value: VALID_TILL },
    });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(
      await screen.findByText(`Asha · valid till Mar ${NEXT_YEAR}`),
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
