"use client";

import { ArtStage } from '@/components/themes/art/ArtStage';
import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { prefersReducedMotion } from "@/lib/anim/reduced-motion";
import { getOrderRepository } from "@/lib/repo";
import { hasEgglessOption, isProductAllowedInBox } from "@/lib/pricing";
import { dietMark } from "@/lib/diet";
import {
  checkoutReadiness,
  getTrayApi,
  sanitizeOpenBox,
  useTrayStore,
  type OpenBoxState,
} from "@/lib/tray-store";
import type { Product, ShopConfig } from "@/lib/types";
import { pushToast } from "@/components/ui/ToastStack";
import { BoxBuilderModal } from "@/components/menu/BoxBuilderModal";
import dynamic from "next/dynamic";
import { MenuFilters } from "@/components/menu/MenuFilters";
import { MenuProductGrid } from "@/components/menu/MenuProductGrid";
import { MobileTrayBar } from "@/components/menu/MobileTrayBar";
import { ProductSheet } from "@/components/menu/ProductSheet";
import { TrayPanel } from "@/components/menu/TrayPanel";

// The checkout (and the order checks it carries) loads only once a customer opens it, so the
// shop page itself downloads less (improvement plan D2).
const CheckoutModal = dynamic(() => import("@/components/checkout/CheckoutModal").then((m) => m.CheckoutModal), {
  ssr: false,
});

export interface MenuClientProps {
  shop: ShopConfig;
  products: Product[];
  initialOccasion?: string;
  initialCategory?: string;
  initialBox?: string;
  initialSize?: number;
  /** An item to open straight away (the landing page's sample opens the celebration cake). */
  initialProduct?: string;
  /** Products the baker marked sold out, by IST date. */
  soldOutProductIdsByDay?: Record<string, string[]>;
  /** Light order page: no GSAP motion (cheap phones). */
  lite?: boolean;
  /**
   * Leave out the "Menu & pre-order" title block, for pages that already open with the shop's own
   * title (the light home page), so the first item sits higher on a phone.
   */
  hidePageHeading?: boolean;
}

/**
 * The menu: basket panel on the left (stacked above on phones), product cards on the right,
 * and an on-demand box builder modal priced by piece sum.
 */
export function MenuClient({
  shop,
  products,
  initialOccasion,
  initialCategory,
  initialBox,
  initialSize,
  initialProduct,
  soldOutProductIdsByDay,
  lite = false,
  hidePageHeading = false,
}: MenuClientProps) {
  const noMotion = () => lite || prefersReducedMotion();
  const flipModuleRef = useRef<typeof import("@/lib/anim/gsap") | null>(null);
  const timersRef = useRef<number[]>([]);
  useEffect(() => {
    if (!lite && !prefersReducedMotion()) {
      void import("@/lib/anim/gsap").then((mod) => {
        flipModuleRef.current = mod;
      });
    }
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.length = 0;
    };
  }, [lite]);
  const tray = useTrayStore(shop.slug);
  const [mounted, setMounted] = useState(false);
  const [takingOrders, setTakingOrders] = useState(true);
  const [activeCategory, setActiveCategory] = useState(() =>
    shop.categories.some((c) => c.id === initialCategory)
      ? initialCategory!
      : "all",
  );
  const [activeOccasion, setActiveOccasion] = useState(() =>
    shop.occasions.some((o) => o.id === initialOccasion)
      ? initialOccasion!
      : "all",
  );
  const [egglessOnly, setEgglessOnly] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [sameDayOnly, setSameDayOnly] = useState(false);
  const [sheetProduct, setSheetProduct] = useState<Product | null>(
    () => products.find((p) => p.id === initialProduct && p.orderStyle === "options" && p.active) ?? null,
  );
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  // Becomes true on the first tap of checkout and stays true, so the modal keeps its state.
  const [checkoutUsed, setCheckoutUsed] = useState(false);
  const [inFlightSlots, setInFlightSlots] = useState<number[]>([]);
  const [bestsellerIds, setBestsellerIds] = useState<Set<string>>(
    () => new Set(),
  );

  const defaultBox =
    shop.boxes.find((b) => b.id === initialBox) ?? shop.boxes[0];
  const [selectedBoxId, setSelectedBoxId] = useState(defaultBox?.id ?? "");
  const [selectedSize, setSelectedSize] = useState(() =>
    defaultBox &&
    initialSize &&
    defaultBox.sizes.some((s) => s.size === initialSize)
      ? initialSize
      : (defaultBox?.sizes[0]?.size ?? 4),
  );
  const hasBoxEligible = useMemo(
    () =>
      shop.boxes.length > 0 &&
      shop.boxes.some((box) =>
        products.some((p) => isProductAllowedInBox(p, box.group)),
      ),
    [shop.boxes, products],
  );
  const [boxModalOpen, setBoxModalOpen] = useState(
    () => Boolean(initialBox) && hasBoxEligible,
  );

  useEffect(() => {
    setMounted(true);
    let active = true;
    const repo = getOrderRepository();
    const sync = () => {
      repo
        .getSettings(shop.slug)
        .then((s) => active && setTakingOrders(s.takingOrders))
        .catch(() => active && setTakingOrders(true));
    };
    sync();
    const unsubscribe = repo.subscribe(shop.slug, sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [shop.slug]);

  // The shop's top sellers get a "Bestseller" tag. Ids only: slow sellers are never shown.
  useEffect(() => {
    let active = true;
    getOrderRepository()
      .listBestsellers(shop.slug)
      .then((ids) => active && setBestsellerIds(new Set(ids)))
      .catch(() => {
        // A missing tag is fine: the menu works without it.
      });
    return () => {
      active = false;
    };
  }, [shop.slug]);

  useEffect(() => {
    if (!mounted || !tray.openBox) return;
    getTrayApi(shop.slug).sanitizeForShop(shop, products);
  }, [mounted, tray.openBox, shop, products]);

  const displayLines = useMemo(
    () => (mounted ? tray.lines : []),
    [mounted, tray.lines],
  );
  const displayOpenBox = useMemo<OpenBoxState | null>(
    () => (mounted && hasBoxEligible ? sanitizeOpenBox(tray.openBox, shop, products) : null),
    [mounted, hasBoxEligible, tray.openBox, shop, products],
  );
  const checkoutState = useMemo(
    () => (mounted ? checkoutReadiness(displayLines, displayOpenBox) : { ok: false, reason: "Your basket is empty" }),
    [mounted, displayOpenBox, displayLines],
  );

  const simpleQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of displayLines) {
      if (line.type === "simple")
        map.set(line.productId, (map.get(line.productId) ?? 0) + line.qty);
    }
    return map;
  }, [displayLines]);

  const boxQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const id of displayOpenBox?.slots ?? []) {
      if (id) map.set(id, (map.get(id) ?? 0) + 1);
    }
    return map;
  }, [displayOpenBox]);

  // Bestsellers first, so the menu opens on what people order most.
  const filteredProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.active &&
          (activeCategory === "all" || p.category === activeCategory) &&
          (activeOccasion === "all" || p.occasions.includes(activeOccasion)) &&
          (!egglessOnly || p.eggless || hasEgglessOption(p)) &&
          (!vegOnly || dietMark(p) === 'veg') &&
          (!sameDayOnly || p.leadHours === 0),
      ).sort((a, b) => Number(bestsellerIds.has(b.id)) - Number(bestsellerIds.has(a.id))),
    [
      bestsellerIds,
      products,
      activeCategory,
      activeOccasion,
      egglessOnly,
      vegOnly,
      sameDayOnly,
    ],
  );

  const ensureBoxAndRun = (boxId: string, size: number, action: () => void) => {
    if (!tray.openBox || tray.openBox.boxId !== boxId)
      tray.startBox(boxId, size);
    action();
  };

  const getNextSlotIndex = (boxId: string, size: number): number | null => {
    if (!tray.openBox || tray.openBox.boxId !== boxId) return 0;
    if (tray.openBox.size !== size && tray.openBox.slots.length < size) {
      return tray.openBox.slots.findIndex((s) => s === null);
    }
    const idx = tray.openBox.slots.findIndex((s) => s === null);
    return idx === -1 ? null : idx;
  };

  const markSlotInFlight = (slotIdx: number) => {
    setInFlightSlots((prev) =>
      prev.includes(slotIdx) ? prev : [...prev, slotIdx],
    );
  };

  const clearSlotInFlight = (slotIdx: number) => {
    setInFlightSlots((prev) => prev.filter((idx) => idx !== slotIdx));
  };

  const handleCardAddToBox = (
    product: Product,
    _sourceEl?: HTMLElement | null,
  ) => {
    const matchingBox =
      shop.boxes.find((b) => b.group === product.boxGroup) ?? shop.boxes[0];
    if (!matchingBox) return;
    const sizeToStart =
      matchingBox.id === selectedBoxId
        ? selectedSize
        : (matchingBox.sizes[0]?.size ?? 4);
    setSelectedBoxId(matchingBox.id);
    setSelectedSize(sizeToStart);

    ensureBoxAndRun(matchingBox.id, sizeToStart, () =>
      tray.addToBox(product.id),
    );
    setBoxModalOpen(true);
    showBoxCount();
  };

  // One message that updates as the box fills ("Box: 3 of 4"), never a stack.
  const showBoxCount = () => {
    const box = getTrayApi(shop.slug).openBox;
    if (!box) return;
    const filled = box.slots.filter(Boolean).length;
    pushToast(
      filled === box.size
        ? `Box full (${filled}/${box.size}) — ready for your basket`
        : `Box: ${filled} of ${box.size} picked`,
      filled === box.size ? "success" : "info",
    );
  };

  // "Add box" stays tappable: with empty slots it says how many more and opens the box builder.
  const commitOrNudge = () => {
    const box = getTrayApi(shop.slug).openBox;
    const remaining = box ? box.slots.filter((s) => s === null).length : selectedSize;
    if (!box || remaining > 0) {
      pushToast(`Pick ${remaining} more to fill your box`, "accent");
      setBoxModalOpen(true);
      return;
    }
    setInFlightSlots([]);
    tray.commitBoxForShop(shop, products);
    setBoxModalOpen(false);
    pushToast("Your box is in the basket", "success");
  };

  const handleBoxQuickAdd = (
    productId: string,
    boxId: string,
    size: number,
  ) => {
    const product = products.find((p) => p.id === productId);
    const cardVisual =
      document.querySelector<HTMLElement>(
        `[data-menu-card="${productId}"] [data-product-visual]`,
      ) ?? null;
    const targetIdx = getNextSlotIndex(boxId, size);

    if (product && cardVisual && targetIdx !== null && !noMotion()) {
      markSlotInFlight(targetIdx);
      ensureBoxAndRun(boxId, size, () => tray.addToBox(productId));
      void import("@/components/menu/FlyToTray").then(({ launchRollToBox }) =>
        launchRollToBox({
          sourceEl: cardVisual,
          product,
          targetSlotIndex: targetIdx,
          onLanded: () => clearSlotInFlight(targetIdx),
        }),
      );
    } else {
      ensureBoxAndRun(boxId, size, () => tray.addToBox(productId));
    }
    showBoxCount();
  };

  const handleFillAssortment = (boxId: string, size: number) => {
    const boxDef = shop.boxes.find((b) => b.id === boxId);
    if (!boxDef) return;
    const candidates = products.filter((p) => isProductAllowedInBox(p, boxDef.group));
    if (candidates.length === 0) return;

    const currentSlots =
      tray.openBox && tray.openBox.boxId === boxId
        ? tray.openBox.slots
        : Array.from({ length: size }, () => null);
    const emptyIndices = currentSlots
      .map((s, idx) => (s === null ? idx : -1))
      .filter((idx) => idx !== -1);

    if (emptyIndices.length === 0) return;

    ensureBoxAndRun(boxId, size, () => {
      emptyIndices.forEach((slotIdx, step) => {
        const pick = candidates[step % candidates.length];
        const cardVisual =
          document.querySelector<HTMLElement>(
            `[data-menu-card="${pick.id}"] [data-product-visual]`,
          ) ?? null;
        if (cardVisual && !noMotion()) {
          markSlotInFlight(slotIdx);
          tray.addToBox(pick.id);
          const id = window.setTimeout(() => {
            void import("@/components/menu/FlyToTray").then(({ launchRollToBox }) =>
              launchRollToBox({
                sourceEl: cardVisual,
                product: pick,
                targetSlotIndex: slotIdx,
                onLanded: () => clearSlotInFlight(slotIdx),
              }),
            );
          }, step * 75);
          timersRef.current.push(id);
        } else {
          tray.addToBox(pick.id);
        }
      });
    });

    showBoxCount();
  };

  const gridRef = useRef<HTMLDivElement>(null);
  const runFilterWithFlip = (update: () => void) => {
    const mod = flipModuleRef.current;
    if (noMotion() || !gridRef.current || !mod || !mod.ensureGsapRegistered()) {
      update();
      return;
    }
    const cards = gridRef.current.querySelectorAll("[data-menu-card]");
    const state = cards.length > 0 ? mod.Flip.getState(cards) : null;
    update();
    if (state) {
      requestAnimationFrame(() => {
        if (!gridRef.current) return;
        const nextCards = gridRef.current.querySelectorAll("[data-menu-card]");
        if (nextCards.length > 0) {
          mod.Flip.from(state, {
            duration: 0.35,
            ease: "power2.out",
            absolute: false,
            simple: true,
          });
        }
      });
    }
  };

  const sharedTrayProps = {
    shop,
    products,
    lines: displayLines,
    openBox: displayOpenBox,
    checkoutState,
    takingOrders,
    onSetSimpleQty: tray.setSimpleQty,
    onRemoveLine: tray.removeLine,
    onClearTray: () => {
      setInFlightSlots([]);
      tray.clearTray();
    },
    onCheckout: () => {
      setCheckoutUsed(true);
      setCheckoutOpen(true);
    },
    soldOutProductIdsByDay,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:px-6 lg:py-10 lg:pb-12">
      {hidePageHeading ? (
        <h2 className="sr-only">Menu &amp; pre-order</h2>
      ) : (
        <div className="relative mb-6 space-y-2 pr-24 sm:pr-48">
          <ArtStage variant="corner" />
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Menu &amp; pre-order
          </h1>
          <p className="text-sm text-ink/75">
            {hasBoxEligible
              ? "Tap any bake to add it to your basket, or build a custom box."
              : "Tap a cake or bake to add it to your basket."}
          </p>
        </div>
      )}

      <MenuFilters
        categories={shop.categories}
        occasions={shop.occasions}
        activeCategory={activeCategory}
        activeOccasion={activeOccasion}
        egglessOnly={egglessOnly}
        vegOnly={vegOnly}
        sameDayOnly={sameDayOnly}
        onCategoryChange={(cat) =>
          runFilterWithFlip(() => setActiveCategory(cat))
        }
        onOccasionChange={(occ) =>
          runFilterWithFlip(() => setActiveOccasion(occ))
        }
        onToggleEggless={() =>
          runFilterWithFlip(() => setEgglessOnly((v) => !v))
        }
        onToggleVeg={() => runFilterWithFlip(() => setVegOnly((v) => !v))}
        onToggleSameDay={() =>
          runFilterWithFlip(() => setSameDayOnly((v) => !v))
        }
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:order-2 lg:col-span-4 lg:sticky lg:top-24">
          <TrayPanel {...sharedTrayProps} />
        </div>

        <div ref={gridRef} className="space-y-8 lg:order-1 lg:col-span-8">
          {/* Keeps headings in order (h1 page, h2 list, h3 items) for screen readers (audit F11c). */}
          <h2 className="sr-only">
            {shop.categories.find((c) => c.id === activeCategory)?.label ?? "All items"}
          </h2>
          {hasBoxEligible && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-ink/15 bg-butter/40 px-4 py-3.5">
              <div className="min-w-0">
                <p className="font-heading text-base font-semibold text-ink">
                  Build a custom box
                </p>
                <p className="text-xs text-ink/75">
                  {displayOpenBox
                    ? `Box in progress: ${displayOpenBox.slots.filter(Boolean).length} of ${displayOpenBox.size} picked`
                    : "Pick a box size and mix your favourite bakes."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBoxModalOpen(true)}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius-button)] bg-ink px-4 py-2 text-xs font-semibold text-cream transition-opacity hover:opacity-90"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Build a box</span>
              </button>
            </div>
          )}
          <MenuProductGrid
            shopSlug={shop.slug}
            products={filteredProducts}
            bestsellerIds={bestsellerIds}
            simpleQtyById={simpleQtyById}
            onAddSimple={(item, sourceEl) => {
              if (!noMotion()) {
                void import("@/components/menu/FlyToTray").then(({ launchFlyToTray }) =>
                  launchFlyToTray(sourceEl ?? null, item, "tray"),
                );
              }
              tray.addSimple(item);
              pushToast(`${item.name} added to your basket`, "success");
            }}
            onSetSimpleQty={tray.setSimpleQty}
            onOpenOptions={setSheetProduct}
            onAddToBox={handleCardAddToBox}
            boxes={shop.boxes}
            boxQtyById={boxQtyById}
            onRemoveFromBox={(product) => {
              tray.removeFromBox(product.id);
              showBoxCount();
            }}
            onResetFilters={() => {
              setActiveCategory("all");
              setActiveOccasion("all");
              setEgglessOnly(false);
              setVegOnly(false);
              setSameDayOnly(false);
            }}
          />
        </div>
      </div>

      <MobileTrayBar
        {...sharedTrayProps}
        onCommitBox={commitOrNudge}
        onOpenBoxBuilder={hasBoxEligible ? () => setBoxModalOpen(true) : undefined}
      />

      {hasBoxEligible && (
        <BoxBuilderModal
          open={boxModalOpen}
          onClose={() => setBoxModalOpen(false)}
          boxes={shop.boxes}
          products={products}
          openBox={displayOpenBox}
          selectedBoxId={displayOpenBox?.boxId ?? selectedBoxId}
          selectedSize={displayOpenBox?.size ?? selectedSize}
          inFlightSlots={inFlightSlots}
          onSelectBoxSize={(boxId, size) => {
            setSelectedBoxId(boxId);
            setSelectedSize(size);
            setInFlightSlots([]);
            if (tray.openBox) tray.startBox(boxId, size);
          }}
          onAddToBox={handleBoxQuickAdd}
          onRemoveSlot={tray.removeBoxSlot}
          onFillBoxWith={(productId, boxId, size) =>
            ensureBoxAndRun(boxId, size, () => {
              setInFlightSlots([]);
              tray.fillBoxWith(productId, size);
            })
          }
          onFillAssortment={handleFillAssortment}
          onCommitBox={commitOrNudge}
          onDiscardBox={() => {
            setInFlightSlots([]);
            tray.discardOpenBox();
          }}
        />
      )}

      <ProductSheet
        shopSlug={shop.slug}
        product={sheetProduct}
        onClose={() => setSheetProduct(null)}
        onConfirm={(product, choices, qty) => {
          tray.addOptionsLine(product, choices, qty);
          setSheetProduct(null);
          pushToast(`${product.name} added — great pick`, "success");
        }}
      />

      {checkoutUsed && (
      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        shop={shop}
        products={products}
        lines={displayLines}
        takingOrders={takingOrders}
        onClearTray={tray.clearTray}
        soldOutProductIdsByDay={soldOutProductIdsByDay}
      />
      )}
    </div>
  );
}
