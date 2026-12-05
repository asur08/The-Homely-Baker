'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ensureGsapRegistered, Flip } from '@/lib/anim/gsap';
import { prefersReducedMotion } from '@/lib/anim/reduced-motion';
import { getOrderRepository } from '@/lib/repo';
import { hasEgglessOption } from '@/lib/pricing';
import { useTrayStore } from '@/lib/tray-store';
import type { Product, ShopConfig } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';
import { BoxBuilder } from '@/components/menu/BoxBuilder';
import { CheckoutModal } from '@/components/checkout/CheckoutModal';
import { launchFlyToTray } from '@/components/menu/FlyToTray';
import { MenuFilters } from '@/components/menu/MenuFilters';
import { MenuProductGrid } from '@/components/menu/MenuProductGrid';
import { MobileTrayBar } from '@/components/menu/MobileTrayBar';
import { ProductSheet } from '@/components/menu/ProductSheet';
import { TrayPanel } from '@/components/menu/TrayPanel';

export interface MenuClientProps {
  shop: ShopConfig;
  products: Product[];
  initialOccasion?: string;
  initialCategory?: string;
  initialBox?: string;
  initialSize?: number;
}

/**
 * Client menu workspace combining filters, BoxBuilder, 4 order-style product cards, and TrayPanel.
 */
export function MenuClient({
  shop,
  products,
  initialOccasion,
  initialCategory,
  initialBox,
  initialSize,
}: MenuClientProps) {
  const tray = useTrayStore(shop.slug);
  const [mounted, setMounted] = useState(false);
  const [takingOrders, setTakingOrders] = useState(true);
  const [activeCategory, setActiveCategory] = useState(() =>
    shop.categories.some((c) => c.id === initialCategory) ? initialCategory! : 'all',
  );
  const [activeOccasion, setActiveOccasion] = useState(() =>
    shop.occasions.some((o) => o.id === initialOccasion) ? initialOccasion! : 'all',
  );
  const [egglessOnly, setEgglessOnly] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [sameDayOnly, setSameDayOnly] = useState(false);
  const [sheetProduct, setSheetProduct] = useState<Product | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const defaultBox = shop.boxes.find((b) => b.id === initialBox) ?? shop.boxes[0];
  const [selectedBoxId, setSelectedBoxId] = useState(defaultBox?.id ?? '');
  const [selectedSize, setSelectedSize] = useState(() =>
    defaultBox && initialSize && defaultBox.sizes.some((s) => s.size === initialSize)
      ? initialSize
      : (defaultBox?.sizes[0]?.size ?? 4),
  );

  useEffect(() => {
    setMounted(true);
    let active = true;
    const repo = getOrderRepository();
    const sync = () => {
      repo.getSettings(shop.slug).then((s) => active && setTakingOrders(s.takingOrders)).catch(() => active && setTakingOrders(true));
    };
    sync();
    const unsubscribe = repo.subscribe(shop.slug, sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [shop.slug]);

  const displayLines = useMemo(() => (mounted ? tray.lines : []), [mounted, tray.lines]);
  const displayOpenBox = mounted ? tray.openBox : null;
  const checkoutState = mounted ? tray.canCheckout() : { ok: false, reason: 'Your tray is empty' };

  const simpleQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of displayLines) {
      if (line.type === 'simple') map.set(line.productId, (map.get(line.productId) ?? 0) + line.qty);
    }
    return map;
  }, [displayLines]);

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.active &&
          (activeCategory === 'all' || p.category === activeCategory) &&
          (activeOccasion === 'all' || p.occasions.includes(activeOccasion)) &&
          (!egglessOnly || p.eggless || hasEgglessOption(p)) &&
          (!vegOnly || p.veg) &&
          (!sameDayOnly || p.leadHours === 0),
      ),
    [products, activeCategory, activeOccasion, egglessOnly, vegOnly, sameDayOnly],
  );

  const showBoxBuilder =
    shop.boxes.length > 0 &&
    (activeCategory === 'all' || activeCategory === 'boxes' || displayOpenBox !== null || Boolean(initialBox));

  const ensureBoxAndRun = (boxId: string, size: number, action: () => void) => {
    if (!tray.openBox || tray.openBox.boxId !== boxId) tray.startBox(boxId, size);
    action();
  };

  const handleCardAddToBox = (product: Product, sourceEl?: HTMLElement | null) => {
    const matchingBox = shop.boxes.find((b) => b.group === product.boxGroup) ?? shop.boxes[0];
    if (!matchingBox) return;
    const sizeToStart = matchingBox.id === selectedBoxId ? selectedSize : (matchingBox.sizes[0]?.size ?? 4);
    setSelectedBoxId(matchingBox.id);
    setSelectedSize(sizeToStart);
    launchFlyToTray(sourceEl ?? null, product, 'box');
    ensureBoxAndRun(matchingBox.id, sizeToStart, () => tray.addToBox(product.id));
    pushToast(`Added ${product.name} to box`, 'info');
  };

  const gridRef = useRef<HTMLDivElement>(null);
  const runFilterWithFlip = (update: () => void) => {
    if (prefersReducedMotion() || !gridRef.current || !ensureGsapRegistered()) {
      update();
      return;
    }
    const cards = gridRef.current.querySelectorAll('[data-menu-card]');
    const state = cards.length > 0 ? Flip.getState(cards) : null;
    update();
    if (state) {
      requestAnimationFrame(() => {
        if (!gridRef.current) return;
        const nextCards = gridRef.current.querySelectorAll('[data-menu-card]');
        if (nextCards.length > 0) {
          Flip.from(state, { duration: 0.35, ease: 'power2.out', absolute: false, simple: true });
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
    onClearTray: tray.clearTray,
    onCheckout: () => setCheckoutOpen(true),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:px-6 lg:py-10 lg:pb-12">
      <div className="mb-6 space-y-2">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Menu &amp; pre-order
        </h1>
        <p className="text-sm text-ink/75">
          Mix signature bakes, build an assortment box, or customise a celebration cake.
        </p>
      </div>

      <MenuFilters
        categories={shop.categories}
        occasions={shop.occasions}
        activeCategory={activeCategory}
        activeOccasion={activeOccasion}
        egglessOnly={egglessOnly}
        vegOnly={vegOnly}
        sameDayOnly={sameDayOnly}
        onCategoryChange={(cat) => runFilterWithFlip(() => setActiveCategory(cat))}
        onOccasionChange={(occ) => runFilterWithFlip(() => setActiveOccasion(occ))}
        onToggleEggless={() => runFilterWithFlip(() => setEgglessOnly((v) => !v))}
        onToggleVeg={() => runFilterWithFlip(() => setVegOnly((v) => !v))}
        onToggleSameDay={() => runFilterWithFlip(() => setSameDayOnly((v) => !v))}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div ref={gridRef} className="space-y-8 lg:order-2 lg:col-span-8">
          {showBoxBuilder && (
            <BoxBuilder
              boxes={shop.boxes}
              products={products}
              openBox={displayOpenBox}
              selectedBoxId={displayOpenBox?.boxId ?? selectedBoxId}
              selectedSize={displayOpenBox?.size ?? selectedSize}
              onSelectBoxSize={(boxId, size) => {
                setSelectedBoxId(boxId);
                setSelectedSize(size);
                if (tray.openBox) tray.startBox(boxId, size);
              }}
              onAddToBox={(productId, boxId, size) => ensureBoxAndRun(boxId, size, () => tray.addToBox(productId))}
              onRemoveSlot={tray.removeBoxSlot}
              onFillBoxWith={(productId, boxId, size) => ensureBoxAndRun(boxId, size, () => tray.fillBoxWith(productId, size))}
              onCommitBox={(pricePaise) => {
                tray.commitBox(pricePaise);
                pushToast('Box added to tray', 'success');
              }}
              onDiscardBox={tray.discardOpenBox}
            />
          )}

          <MenuProductGrid
            shopSlug={shop.slug}
            products={filteredProducts}
            simpleQtyById={simpleQtyById}
            onAddSimple={(item, sourceEl) => {
              launchFlyToTray(sourceEl ?? null, item, 'tray');
              tray.addSimple(item);
              pushToast(`Added ${item.name}`, 'success');
            }}
            onSetSimpleQty={tray.setSimpleQty}
            onOpenOptions={setSheetProduct}
            onAddToBox={handleCardAddToBox}
            onResetFilters={() => {
              setActiveCategory('all');
              setActiveOccasion('all');
              setEgglessOnly(false);
              setVegOnly(false);
              setSameDayOnly(false);
            }}
          />
        </div>

        <div className="lg:order-1 lg:col-span-4 lg:sticky lg:top-24">
          <TrayPanel {...sharedTrayProps} />
        </div>
      </div>

      <MobileTrayBar {...sharedTrayProps} />

      <ProductSheet
        product={sheetProduct}
        onClose={() => setSheetProduct(null)}
        onConfirm={(product, choices, qty) => {
          tray.addOptionsLine(product, choices, qty);
          setSheetProduct(null);
          pushToast(`Added ${product.name} to tray`, 'success');
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        shop={shop}
        products={products}
        lines={displayLines}
        takingOrders={takingOrders}
        onClearTray={tray.clearTray}
      />
    </div>
  );
}
