"use client";

import { useEffect, useState } from "react";
import { ChevronUp, ShoppingBag, X } from "lucide-react";
import { formatInr } from "@/lib/format";
import { calculateOpenBoxTotalPaise, isProductAllowedInBox } from "@/lib/pricing";
import {
  countBasketItems,
  type CheckoutCheck,
  type OpenBoxState,
} from "@/lib/tray-store";
import type { Product, ShopConfig, TrayLine } from "@/lib/types";
import { TrayContents } from "@/components/menu/TrayPanel";
import { useBump } from "@/lib/anim/use-bump";
import { usePageScrollLock } from "@/components/site/SmoothScrollProvider";

interface MobileTrayBarProps {
  shop: ShopConfig;
  products: Product[];
  lines: TrayLine[];
  openBox: OpenBoxState | null;
  checkoutState: CheckoutCheck;
  takingOrders: boolean;
  onSetSimpleQty: (productId: string, qty: number) => void;
  onRemoveLine: (index: number) => void;
  onClearTray: () => void;
  onCheckout: () => void;
  /** Adds the finished box to the tray, so a phone user isn't left with a greyed-out Check out. */
  onCommitBox?: (pricePaise: number) => void;
  /** Opens the on-demand box builder modal (e.g. to finish an open box). */
  onOpenBoxBuilder?: () => void;
  /** Products the baker marked sold out, by IST date. */
  soldOutProductIdsByDay?: Record<string, string[]>;
}

/**
 * Phone bottom bar: the basket count and total, "Add box" while a box is filling, and "Check out",
 * which opens the basket first so customers see what they're ordering before the checkout steps.
 */
export function MobileTrayBar(props: MobileTrayBarProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const { lines, openBox, checkoutState, takingOrders, onCheckout } = props;
  const productMap = new Map(props.products.map((p) => [p.id, p]));
  const openBoxDef = openBox
    ? props.shop.boxes.find((b) => b.id === openBox.boxId)
    : undefined;
  const normalizedOpenBox: OpenBoxState | null =
    openBox && openBoxDef
      ? {
          ...openBox,
          slots: openBox.slots.map((id) => {
            const product = id ? productMap.get(id) : undefined;
            return product && isProductAllowedInBox(product, openBoxDef.group) ? id : null;
          }),
        }
      : null;
  const itemCount = countBasketItems(lines, normalizedOpenBox);
  const bump = useBump(itemCount, true, true);
  usePageScrollLock(sheetOpen);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheetOpen]);

  if (lines.length === 0 && !normalizedOpenBox) return null;

  const canSubmit = checkoutState.ok && takingOrders;
  const boxRemaining = normalizedOpenBox
    ? normalizedOpenBox.slots.filter((s) => s === null).length
    : 0;
  const openBoxPricePaise = normalizedOpenBox
    ? calculateOpenBoxTotalPaise(normalizedOpenBox.slots, productMap)
    : 0;
  // One price everywhere: the box being filled counts as the sum of its chosen items.
  const subtotalPaise =
    lines.reduce((sum, line) => sum + line.pricePaise, 0) +
    (normalizedOpenBox && normalizedOpenBox.slots.some(Boolean) ? openBoxPricePaise : 0);
  const showAddBox = !!normalizedOpenBox && boxRemaining === 0 && !!props.onCommitBox;
  const showFinishBox = !!normalizedOpenBox && boxRemaining > 0 && !!props.onOpenBoxBuilder;

  return (
    <>
      <div
        data-testid="mobile-tray-bar"
        className="motion-rise fixed inset-x-0 bottom-0 z-40 border-t border-ink/15 bg-cream/95 px-4 py-3 shadow-[var(--shadow-warm)] backdrop-blur lg:hidden"
      >
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <span
              key={bump}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-ink ${
                bump > 0 ? "motion-pop" : ""
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-ink">
                {itemCount} {itemCount === 1 ? "item" : "items"} ·{" "}
                {formatInr(subtotalPaise)}
              </p>
              {normalizedOpenBox ? (
                <div
                  className="mt-0.5 flex items-center gap-1"
                  data-mobile-box-slot
                >
                  {normalizedOpenBox.slots.map((slotId, idx) => (
                    <span
                      key={idx}
                      className={`inline-block h-2.5 w-2.5 rounded-full border ${
                        slotId
                          ? "border-ink bg-accent"
                          : "border-ink/30 bg-butter/80"
                      }`}
                    />
                  ))}
                  <span className="ml-1 truncate text-[10px] font-semibold text-ink/75">
                    Box: {normalizedOpenBox.slots.filter(Boolean).length} of {normalizedOpenBox.size}
                    {boxRemaining > 0 ? ` · ${boxRemaining} more` : " · full"}
                  </span>
                </div>
              ) : (
                <p className="flex items-center gap-1 truncate text-[11px] text-ink/70">
                  <span>
                    {!takingOrders
                      ? "Orders paused"
                      : !checkoutState.ok
                        ? checkoutState.reason
                        : "See your basket"}
                  </span>
                  <ChevronUp className="h-3 w-3 shrink-0" />
                </p>
              )}
            </div>
          </button>

          {showAddBox ? (
            <button
              type="button"
              disabled={!takingOrders}
              onClick={() => props.onCommitBox?.(openBoxPricePaise)}
              className="shrink-0 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-cream disabled:cursor-not-allowed disabled:opacity-45"
            >
              Add box · {formatInr(openBoxPricePaise)}
            </button>
          ) : showFinishBox ? (
            <button
              type="button"
              onClick={props.onOpenBoxBuilder}
              className="shrink-0 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-cream"
            >
              Finish box
            </button>
          ) : (
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => setSheetOpen(true)}
              className="shrink-0 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-cream disabled:cursor-not-allowed disabled:opacity-45"
            >
              Check out
            </button>
          )}
        </div>
      </div>

      {sheetOpen && (
        <div
          className="motion-scrim fixed inset-0 z-50 flex items-end bg-ink/45 backdrop-blur-xs lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSheetOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Your basket"
            data-lenis-prevent
            className="motion-sheet max-h-[85dvh] w-full overflow-y-auto overscroll-contain rounded-t-[var(--radius-modal)] border-t border-ink/15 bg-cream p-5 shadow-[var(--shadow-warm)]"
          >
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close basket"
                className="hit-area inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <TrayContents
              {...props}
              openBox={normalizedOpenBox}
              actionLabel="Continue"
              onCheckout={() => {
                setSheetOpen(false);
                onCheckout();
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
