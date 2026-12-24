"use client";

import { useEffect, useState } from "react";
import { getOrderRepository } from "@/lib/repo";
import { hasEgglessOption } from "@/lib/pricing";
import { dietMark } from "@/lib/diet";
import type { Product } from "@/lib/types";

/**
 * Whether the shop is taking orders right now (kept live) and which items are its bestsellers.
 * Split out of MenuClient (plan G2).
 */
export function useMenuShopData(slug: string): { takingOrders: boolean; bestsellerIds: Set<string> } {
  const [takingOrders, setTakingOrders] = useState(true);
  const [bestsellerIds, setBestsellerIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    const repo = getOrderRepository();
    const sync = () => {
      repo
        .getSettings(slug)
        .then((s) => active && setTakingOrders(s.takingOrders))
        .catch(() => active && setTakingOrders(true));
    };
    sync();
    const unsubscribe = repo.subscribe(slug, sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [slug]);

  // The shop's top sellers get a "Bestseller" tag. Ids only: slow sellers are never shown.
  useEffect(() => {
    let active = true;
    getOrderRepository()
      .listBestsellers(slug)
      .then((ids) => active && setBestsellerIds(new Set(ids)))
      .catch(() => {
        // A missing tag is fine: the menu works without it.
      });
    return () => {
      active = false;
    };
  }, [slug]);

  return { takingOrders, bestsellerIds };
}

export interface MenuFilterState {
  category: string;
  occasion: string;
  egglessOnly: boolean;
  vegOnly: boolean;
  sameDayOnly: boolean;
}

/** The items the filters let through, bestsellers first. */
export function filterMenu(products: Product[], f: MenuFilterState, bestsellerIds: Set<string>): Product[] {
  return products
    .filter(
      (p) =>
        p.active &&
        (f.category === "all" || p.category === f.category) &&
        (f.occasion === "all" || (p.occasions as readonly string[]).includes(f.occasion)) &&
        (!f.egglessOnly || p.eggless || hasEgglessOption(p)) &&
        (!f.vegOnly || dietMark(p) === "veg") &&
        (!f.sameDayOnly || p.leadHours === 0),
    )
    .sort((a, b) => Number(bestsellerIds.has(b.id)) - Number(bestsellerIds.has(a.id)));
}
