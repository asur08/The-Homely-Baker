// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { getTrayApi } from "@/lib/tray-store";
import { formatInr } from "@/lib/format";
import type { Product } from "@/lib/types";
import { config } from "@/tenants/eroor-demo/config";
import { products } from "@/tenants/eroor-demo/products";
import MenuPage from "@/app/s/[slug]/(site)/menu/page";
import { Header } from "@/components/site/Header";
import { MenuClient } from "@/components/menu/MenuClient";
import { ProductEditor } from "@/components/kitchen/ProductEditor";
import { ProductCard } from "@/components/menu/ProductCard";

const mockNotFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: () => mockNotFound(),
  usePathname: () => "/s/eroor-demo/menu",
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("TrayStore box validation and multi-shop keys", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("blocks checkout while a box is partially filled and allows once full", () => {
    const store = getTrayApi("eroor-demo");
    const boxDef = config.boxes[0];
    const boxProd = products.find((p) => p.boxGroup === boxDef.group)!;

    expect(store.canCheckout()).toEqual({
      ok: false,
      reason: "Your basket is empty",
    });

    store.startBox(boxDef.id, boxDef.sizes[0].size);
    store.addToBox(boxProd.id);
    expect(store.canCheckout().ok).toBe(false);
    expect(store.canCheckout().reason).toContain("more");

    store.fillBoxWith(boxProd.id, boxDef.sizes[0].size);
    store.commitBox(boxDef.sizes[0].pricePaise);
    expect(store.canCheckout().ok).toBe(true);
    expect(window.localStorage.getItem("tray:eroor-demo")).toBeTruthy();
    expect(window.localStorage.getItem("tray:other-shop")).toBeNull();
  });

  it("supports simple, options, box slot removal, and per-slug isolation", () => {
    const shopA = getTrayApi("eroor-demo");
    const shopB = getTrayApi("other-shop");
    const simpleProd = products.find((p) => p.orderStyle === "simple")!;
    const optionsProd = products.find((p) => p.orderStyle === "options")!;
    const boxDef = config.boxes[0];
    const boxProd = products.find((p) => p.boxGroup === boxDef.group)!;

    shopA.addSimple(simpleProd);
    expect(getTrayApi("eroor-demo").lines).toHaveLength(1);
    expect(getTrayApi("other-shop").lines).toHaveLength(0);

    shopA.setSimpleQty(simpleProd.id, 3);
    expect(getTrayApi("eroor-demo").lines[0]).toMatchObject({
      type: "simple",
      productId: simpleProd.id,
      qty: 3,
      pricePaise: simpleProd.pricePaise * 3,
    });

    shopA.addOptionsLine(
      optionsProd,
      {
        weight: "1",
        flavour: "biscoff",
        eggless: true,
        message: "Happy Birthday!",
      },
      1,
    );
    expect(getTrayApi("eroor-demo").lines).toHaveLength(2);
    // 75000 base + 65000 (1kg) + 15000 (biscoff) + 8000 (eggless) = 163000 paise
    expect(getTrayApi("eroor-demo").lines[1].pricePaise).toBe(163000);

    shopA.startBox(boxDef.id, 4);
    shopA.addToBox(boxProd.id);
    shopA.addToBox(boxProd.id);
    shopA.removeBoxSlot(0);
    expect(
      getTrayApi("eroor-demo").openBox?.slots.filter(Boolean),
    ).toHaveLength(1);
    expect(getTrayApi("eroor-demo").canCheckout()).toEqual({
      ok: false,
      reason: "Pick 3 more to fill your box",
    });

    shopA.discardOpenBox();
    expect(getTrayApi("eroor-demo").openBox).toBeNull();
    expect(getTrayApi("eroor-demo").canCheckout().ok).toBe(true);
  });

  it("sanitizeForShop prunes ineligible slots and commitBoxForShop computes piece-sum pricing", () => {
    const store = getTrayApi("eroor-demo");
    const boxDef = config.boxes[0];
    const eligible = products.filter((p) => p.active && p.boxGroup === boxDef.group);
    const first = eligible[0]!;
    const second = eligible[1]!;

    store.startBox(boxDef.id, 4);
    store.addToBox(first.id);
    store.addToBox("deleted-product");
    store.addToBox(second.id);
    store.addToBox(first.id);

    const spy = vi.spyOn(Storage.prototype, "setItem");
    store.sanitizeForShop(config, products);
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();

    expect(getTrayApi("eroor-demo").openBox?.slots).toEqual([
      first.id,
      null,
      second.id,
      first.id,
    ]);

    store.addToBox(second.id);
    store.commitBoxForShop(config, products);
    expect(getTrayApi("eroor-demo").openBox).toBeNull();
    expect(getTrayApi("eroor-demo").lines[0]).toMatchObject({
      type: "box",
      boxId: boxDef.id,
      size: 4,
      pricePaise: first.pricePaise * 2 + second.pricePaise * 2,
    });
  });
});

describe("/menu page & 4 order styles UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
    getTrayApi("eroor-demo").clearTray();
    getTrayApi("other-shop").clearTray();
    mockNotFound.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("awaits params and searchParams in MenuPage and calls notFound for unknown slug", async () => {
    await expect(
      MenuPage({
        params: Promise.resolve({ slug: "missing-shop" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    const tree = await MenuPage({
      params: Promise.resolve({ slug: "eroor-demo" }),
      searchParams: Promise.resolve({
        occasion: "gift-boxes",
        box: "tasting-box",
        size: "6",
      }),
    });

    render(tree);
    expect(screen.getByRole("heading", { name: "Box of 6" })).toBeTruthy();
    expect(screen.getByText("Box: 0 of 6")).toBeTruthy();
  });

  it("filters by category, occasion, and dietary quick toggles", () => {
    const activeProducts = products.filter((p) => p.active);
    render(<MenuClient shop={config} products={activeProducts} />);

    // Diet, same-day and occasion filters sit behind the Filter button.
    fireEvent.click(screen.getByRole("button", { name: /Filter/ }));
    // Same day filter should keep only leadHours === 0 items (Whole-Wheat Cinnamon Rolls)
    fireEvent.click(screen.getByRole("button", { name: "Same day" }));
    expect(
      screen.getByText("Whole-Wheat Cinnamon Rolls (Pack of 4)"),
    ).toBeTruthy();
    expect(screen.queryByText("Signature Celebration Cake")).toBeNull();

    // Toggle Same day off and select Celebration Cakes category
    fireEvent.click(screen.getByRole("button", { name: "Same day" }));
    fireEvent.click(screen.getByRole("button", { name: "Celebration Cakes" }));
    expect(screen.getByText("Signature Celebration Cake")).toBeTruthy();
    expect(
      screen.queryByText("Whole-Wheat Cinnamon Rolls (Pack of 4)"),
    ).toBeNull();

    // Switch back to All and check Signature Celebration Cake badge + Eggless filter
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    const celebrationCard = screen
      .getByText("Signature Celebration Cake")
      .closest("article")!;
    expect(within(celebrationCard).queryByText("Eggless")).toBeNull();
    expect(within(celebrationCard).getByText("Eggless option")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Eggless" }));
    const productGrid = screen.getByTestId("product-grid");
    expect(
      within(productGrid).queryByText("Pistachio & Rose Macaron"),
    ).toBeNull();
    expect(
      within(productGrid).getByText("Mini Speculoos Crunch Cheesecake"),
    ).toBeTruthy();
    expect(
      within(productGrid).getByText("Signature Celebration Cake"),
    ).toBeTruthy();
  });

  it("handles simple, options, box, and enquiry order styles and updates Header badge live", async () => {
    const activeProducts = products.filter((p) => p.active);
    render(
      <>
        <Header shop={config} />
        <MenuClient shop={config} products={activeProducts} />
      </>,
    );

    // 1. Simple item: Add + stepper + live Header badge sync
    const simpleCard = screen
      .getByText("Whole-Wheat Cinnamon Rolls (Pack of 4)")
      .closest("article")!;
    fireEvent.click(within(simpleCard).getByRole("button", { name: "Add" }));

    await waitFor(() => {
      expect(screen.getByLabelText("View basket (1 items)")).toBeTruthy();
    });

    fireEvent.click(
      within(simpleCard).getByRole("button", { name: "Increase quantity" }),
    );
    await waitFor(() => {
      expect(screen.getByLabelText("View basket (2 items)")).toBeTruthy();
    });

    // 2. Options item: opens ProductSheet, live price + live plaque text preview
    const optionsCard = screen
      .getByText("Signature Celebration Cake")
      .closest("article")!;
    fireEvent.click(
      within(optionsCard).getByRole("button", { name: "Choose" }),
    );

    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /1 kg/i }));
    fireEvent.click(within(dialog).getByLabelText(/Make it 100% Eggless/i));
    fireEvent.change(within(dialog).getByLabelText(/Message on cake plaque/i), {
      target: { value: "Happy 30th Maya" },
    });

    // Reference photo upload uses resizeImageToDataUrl (validates MIME) and resets input value
    const photoInput = within(dialog).getByLabelText(
      /Reference colour or sketch/i,
    ) as HTMLInputElement;
    const invalidFile = new File(["hello"], "notes.txt", {
      type: "text/plain",
    });
    fireEvent.change(photoInput, { target: { files: [invalidFile] } });
    await waitFor(() => {
      expect(
        within(dialog).getByText(/Please upload an image file/i),
      ).toBeTruthy();
    });

    const refFile = new File(["pngbytes"], "cake-ref.png", {
      type: "image/png",
    });
    fireEvent.change(photoInput, { target: { files: [refFile] } });
    await waitFor(() => {
      expect(within(dialog).getByText("Photo attached")).toBeTruthy();
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    expect(within(dialog).queryByText("Photo attached")).toBeNull();
    fireEvent.change(photoInput, { target: { files: [refFile] } });
    await waitFor(() => {
      expect(within(dialog).getByText("Photo attached")).toBeTruthy();
    });

    // Live plaque preview & live price: 75000 + 65000 + 8000 = 148000 (₹1,480)
    expect(
      within(dialog).getByTestId("cake-plaque-preview").textContent,
    ).toContain("Happy 30th Maya");
    expect(
      within(dialog).getByRole("button", { name: /Add to basket/i }).textContent,
    ).toContain(formatInr(148000));

    fireEvent.click(
      within(dialog).getByRole("button", { name: /Add to basket/i }),
    );
    await waitFor(() => {
      expect(screen.getByLabelText("View basket (3 items)")).toBeTruthy();
    });

    // 3. Box item: add to box blocks checkout until full, then commitBox unblocks
    const macaronCard = screen
      .getByRole("heading", { name: "Pistachio & Rose Macaron" })
      .closest("article")!;
    fireEvent.click(
      within(macaronCard).getByRole("button", { name: "Add to box" }),
    );

    expect(within(screen.getByTestId("box-builder")).getByText("Box: 1 of 4")).toBeTruthy();
    const trayPanel = screen.getByTestId("tray-panel");
    const checkoutBtn = within(trayPanel).getByRole("button", {
      name: "Check out",
    });
    expect((checkoutBtn as HTMLButtonElement).disabled).toBe(true);
    expect(trayPanel.textContent).toContain("Pick 3 more to fill your box");

    const boxSection = screen.getByTestId("box-builder");
    const fillButtons = within(boxSection).getAllByRole("button", {
      name: /^Fill box with /,
    });
    fireEvent.click(fillButtons[0]);
    expect(within(boxSection).getByText("Box: 4 of 4")).toBeTruthy();

    fireEvent.click(
      within(boxSection).getByRole("button", { name: /Add box to basket/i }),
    );
    await waitFor(() => {
      expect(
        (
          within(trayPanel).getByRole("button", {
            name: "Check out",
          }) as HTMLButtonElement
        ).disabled,
      ).toBe(false);
    });

    // 4. Enquiry item: links to /s/eroor-demo/custom
    const enquiryCard = screen
      .getByText("Custom Tiered & Theme Cake")
      .closest("article")!;
    const enquireLink = within(enquiryCard).getByRole("link", {
      name: /Enquire/i,
    });
    expect(enquireLink.getAttribute("href")).toBe("/s/eroor-demo/custom");
  });

  it("disables checkout with paused reason when takingOrders is false", async () => {
    window.localStorage.setItem(
      "settings:eroor-demo",
      JSON.stringify({ shopSlug: "eroor-demo", takingOrders: false }),
    );
    const simpleProd = products.find((p) => p.orderStyle === "simple")!;
    getTrayApi("eroor-demo").addSimple(simpleProd);

    render(
      <MenuClient shop={config} products={products.filter((p) => p.active)} />,
    );

    const trayPanel = screen.getByTestId("tray-panel");
    await waitFor(() => {
      const btn = within(trayPanel).getByRole("button", {
        name: "Check out",
      }) as HTMLButtonElement;
      expect(btn.disabled).toBe(true);
      expect(trayPanel.textContent).toContain("paused");
    });
  });

  it("closes MobileTrayBar review sheet on Escape and does not block checkout on size-pill preview", async () => {
    const simpleProd = products.find((p) => p.orderStyle === "simple")!;
    getTrayApi("eroor-demo").addSimple(simpleProd);

    render(
      <MenuClient shop={config} products={products.filter((p) => p.active)} />,
    );

    // Clicking box size pill before adding box items should only preview size, not block checkout
    fireEvent.click(screen.getByRole("button", { name: /Build a box/i }));
    fireEvent.click(screen.getByRole("button", { name: /Box of 6/i }));
    expect(screen.getByRole("heading", { name: "Box of 6" })).toBeTruthy();
    expect(getTrayApi("eroor-demo").openBox).toBeNull();
    expect(getTrayApi("eroor-demo").canCheckout()).toEqual({ ok: true });
    fireEvent.click(screen.getByRole("button", { name: "Close box builder" }));

    // Open MobileTrayBar review sheet and verify Escape closes it
    const mobileBar = screen.getByTestId("mobile-tray-bar");
    fireEvent.click(within(mobileBar).getByText(/See your basket/i));
    expect(screen.getByRole("dialog", { name: "Your basket" })).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Your basket" })).toBeNull();
    });
  });

  it("lets a phone user add a full box from the bottom bar, then check out", async () => {
    const box = config.boxes[0];
    const size = box.sizes[0];
    const boxProduct = products.find(
      (p) => p.active && p.orderStyle === "box",
    )!;
    const api = getTrayApi("eroor-demo");
    api.startBox(box.id, size.size);
    api.fillBoxWith(boxProduct.id, size.size);

    render(
      <MenuClient shop={config} products={products.filter((p) => p.active)} />,
    );
    const mobileBar = screen.getByTestId("mobile-tray-bar");
    const addBox = within(mobileBar).getByRole("button", { name: /Add box/ });
    expect(addBox.textContent).toContain(formatInr(size.pricePaise));
    expect(
      within(mobileBar).queryByRole("button", { name: "Check out" }),
    ).toBeNull();

    fireEvent.click(addBox);
    await waitFor(() => {
      expect(getTrayApi("eroor-demo").openBox).toBeNull();
    });
    const checkout = within(screen.getByTestId("mobile-tray-bar")).getByRole(
      "button",
      {
        name: "Check out",
      },
    ) as HTMLButtonElement;
    expect(checkout.disabled).toBe(false);
  });

  it("handles localStorage QuotaExceededError cleanly without crashing", () => {
    const simpleProd = products.find((p) => p.orderStyle === "simple")!;
    const setItemSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      });

    try {
      const store = getTrayApi("eroor-demo");
      expect(() => store.addSimple(simpleProd)).not.toThrow();
      expect(getTrayApi("eroor-demo").lines).toHaveLength(1);
    } finally {
      setItemSpy.mockRestore();
    }
  });

  it("does not render box-builder inline on initial render and opens BoxBuilderModal on demand with baker-approved items and sum-of-items total", async () => {
    const activeProducts = products
      .filter((p) => p.active)
      .map((p) =>
        p.id === "wheat-cinnamon-rolls-4" ? { ...p, allowInBox: true } : p,
      );

    render(<MenuClient shop={config} products={activeProducts} />);

    // Box builder dialog is NOT open/visible in the sidebar initially
    expect(screen.queryByTestId("box-builder")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();

    // Clicking "Build a box" opens a role="dialog" window showing only isProductAllowedInBox items
    fireEvent.click(screen.getByRole("button", { name: /Build a box/i }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.hasAttribute("data-lenis-prevent")).toBe(true);

    const quickPick = within(dialog).getByTestId("quick-pick");
    expect(within(quickPick).getByText("Pistachio & Rose Macaron")).toBeTruthy();
    expect(within(quickPick).getByText("Mini Speculoos Crunch Cheesecake")).toBeTruthy();
    expect(within(quickPick).getByText("Whole-Wheat Cinnamon Rolls (Pack of 4)")).toBeTruthy();
    // Unapproved simple item & options item are excluded
    expect(within(quickPick).queryByText("Malabar Cardamom & Almond Loaf")).toBeNull();
    expect(within(quickPick).queryByText("Signature Celebration Cake")).toBeNull();

    // Adding 2 x ₹130 macarons + 2 x ₹150 cheesecakes = ₹560 (56000 paise)
    const addMacaron = within(quickPick).getByRole("button", {
      name: /Add one Pistachio & Rose Macaron/i,
    });
    const addCheesecake = within(quickPick).getByRole("button", {
      name: /Add one Mini Speculoos Crunch Cheesecake/i,
    });
    fireEvent.click(addMacaron);
    fireEvent.click(addMacaron);
    fireEvent.click(addCheesecake);
    fireEvent.click(addCheesecake);

    const commitBtn = within(dialog).getByRole("button", {
      name: /Add box to basket · ₹560/i,
    });
    expect(commitBtn).toBeTruthy();
    fireEvent.click(commitBtn);

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    const lines = getTrayApi("eroor-demo").lines;
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      type: "box",
      pricePaise: 56000,
    });
  });

  it("ProductEditor toggles Allow in Build-Your-Own Box and saves allowInBox: true on a simple product", async () => {
    const simpleProd = products.find((p) => p.orderStyle === "simple")!;
    const onSave = vi.fn(async (_product: Product) => true);

    render(
      <ProductEditor
        shop={config}
        product={simpleProd}
        takenIds={new Set(products.map((p) => p.id))}
        nextSort={products.length + 1}
        disabled={false}
        onSave={onSave}
        onCancel={() => {}}
      />,
    );

    const checkbox = screen.getByLabelText(/Allow in Build-Your-Own Box/i) as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Save item" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toMatchObject({
      id: simpleProd.id,
      allowInBox: true,
    });
  });

  it("BoxBuilderModal shows empty ₹0 state and keeps first 4 items on 6 -> 4 resize with recalculated sum", () => {
    const activeProducts = products.filter((p) => p.active);
    render(<MenuClient shop={config} products={activeProducts} />);

    fireEvent.click(screen.getByRole("button", { name: /Build a box/i }));
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("button", { name: /Add box to basket · ₹0/i }),
    ).toBeTruthy();

    // Switch to Box of 6
    fireEvent.click(within(dialog).getByRole("button", { name: "Box of 6" }));
    expect(within(dialog).getByText("Box: 0 of 6")).toBeTruthy();

    const quickPick = within(dialog).getByTestId("quick-pick");
    const addMacaron = within(quickPick).getByRole("button", {
      name: /Add one Pistachio & Rose Macaron/i,
    }); // 13000
    const addCheesecake = within(quickPick).getByRole("button", {
      name: /Add one Mini Speculoos Crunch Cheesecake/i,
    }); // 15000

    // Fill 5 slots: [macaron, macaron, cheesecake, cheesecake, macaron]
    fireEvent.click(addMacaron);
    fireEvent.click(addMacaron);
    fireEvent.click(addCheesecake);
    fireEvent.click(addCheesecake);
    fireEvent.click(addMacaron);
    expect(within(dialog).getByText("Box: 5 of 6")).toBeTruthy();
    // 3 * 130 + 2 * 150 = 690
    expect(
      within(dialog).getByRole("button", { name: /Add box to basket · ₹690/i }),
    ).toBeTruthy();

    // Resize 6 -> 4: keeps first 4 items [130, 130, 150, 150] = ₹560
    fireEvent.click(within(dialog).getByRole("button", { name: "Box of 4" }));
    expect(within(dialog).getByText("Box: 4 of 4")).toBeTruthy();
    expect(
      within(dialog).getByRole("button", { name: /Add box to basket · ₹560/i }),
    ).toBeTruthy();
  });

  it("ProductCard hides dead Add-to-box button when shop disabled boxes and MenuClient ignores stale openBox on checkout", async () => {
    const boxProd = products.find((p) => p.active && p.orderStyle === "box")!;
    render(
      <ProductCard
        shopSlug={config.slug}
        product={boxProd}
        simpleQty={0}
        onAddSimple={vi.fn()}
        onSetSimpleQty={vi.fn()}
        onOpenOptions={vi.fn()}
        onAddToBox={vi.fn()}
        box={undefined}
      />,
    );
    expect(screen.queryByRole("button", { name: /Add to box/i })).toBeNull();
    expect(screen.getByText(/Unavailable for box/i)).toBeTruthy();

    cleanup();

    // Leftover openBox in localStorage when shop has boxes: [] should not block checkout
    const simpleProd = products.find((p) => p.active && p.orderStyle === "simple")!;
    const api = getTrayApi("eroor-demo");
    api.addSimple(simpleProd);
    api.startBox(config.boxes[0].id, 4);
    api.addToBox(boxProd.id);

    render(
      <MenuClient
        shop={{ ...config, boxes: [] }}
        products={products.filter((p) => p.active)}
      />,
    );

    const trayPanel = screen.getByTestId("tray-panel");
    await waitFor(() => {
      const btn = within(trayPanel).getByRole("button", {
        name: "Check out",
      }) as HTMLButtonElement;
      expect(btn.disabled).toBe(false);
    });
  });

  it("ignores stale deactivated product IDs in openBox from localStorage", async () => {
    const boxProd = products.find((p) => p.active && p.orderStyle === "box")!;
    const api = getTrayApi("eroor-demo");
    api.startBox(config.boxes[0].id, 4);
    api.addToBox("stale-deactivated-id");
    api.addToBox(boxProd.id);

    render(
      <MenuClient shop={config} products={products.filter((p) => p.active)} />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Build a box/i }));
    const dialog = screen.getByRole("dialog");
    await waitFor(() => {
      expect(within(dialog).getByText("Box: 1 of 4")).toBeTruthy();
      expect(
        within(dialog).getByRole("button", {
          name: new RegExp(`Add box to basket · ${formatInr(boxProd.pricePaise)}`),
        }),
      ).toBeTruthy();
    });
  });
});
