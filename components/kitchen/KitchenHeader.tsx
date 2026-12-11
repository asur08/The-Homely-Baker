"use client";

import Link from "next/link";
import { ArrowLeft, ChefHat } from "lucide-react";
import type { ShopConfig } from "@/lib/types";

interface KitchenHeaderProps {
  shop: ShopConfig;
  takingOrders: boolean;
  onToggleTakingOrders: () => void;
}

/**
 * Sticky 375px-friendly kitchen header with shop name, Back to site link, Taking orders switch,
 * and (live mode only) a Log out link.
 */
export function KitchenHeader({
  shop,
  takingOrders,
  onToggleTakingOrders,
}: KitchenHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-ink">
            <ChefHat className="h-4 w-4" />
          </span>
          <div>
            <h1 className="font-display text-base font-bold leading-tight text-ink sm:text-lg">
              {shop.name}
            </h1>
            <Link
              href={`/s/${shop.slug}`}
              className="hit-area inline-flex items-center gap-1 text-sm font-medium text-ink/75 hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to site
            </Link>
            <Link
              href={`/report?from=/s/${shop.slug}/kitchen&shop=${shop.slug}`}
              className="hit-area ml-3 inline-flex items-center text-sm font-medium text-ink/75 underline hover:text-ink"
            >
              Report a problem
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {process.env.NEXT_PUBLIC_DATA_MODE === "live" && (
            <a
              href="/logout"
              className="rounded-full border border-ink/20 px-3 py-1.5 text-sm font-semibold text-ink"
            >
              Log out
            </a>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={takingOrders}
            aria-label="Taking orders"
            onClick={onToggleTakingOrders}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
              takingOrders
                ? "border-success/30 bg-success/15 text-success-ink"
                : "border-accent/35 bg-accent/15 text-accent-ink"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${takingOrders ? "bg-success" : "bg-accent"}`}
              aria-hidden="true"
            />
            <span>{takingOrders ? "Taking orders" : "Paused"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
