'use client';

import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { getOrderRepository } from '@/lib/repo';
import { useTrayStore } from '@/lib/tray-store';
import type { Product, ShopConfig } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';
import { BoxBuilder } from '@/components/menu/BoxBuilder';
import { MenuFilters } from '@/components/menu/MenuFilters';
import { MobileTrayBar } from '@/components/menu/MobileTrayBar';
import { ProductCard } from '@/components/menu/ProductCard';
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
  const [selectedSize, setSelectedSize] = useState(() => {
    if (defaultBox && initialSize && defaultBox.sizes.some((s) => s.size === initialSize)) {
      return initialSize;
    }
    return defaultBox?.sizes[0]?.size ?? 4;
  });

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
      products.filter((p) => {
        if (!p.active) return false;
        if (activeCategory !== 'all' && p.category !== activeCategory) return false;
        if (activeOccasion !== 'all' && !p.occasions.includes(activeOccasion)) return false;
        if (egglessOnly && !p.eggless) return false;
        if (vegOnly && !p.veg) return false;
        if (sameDayOnly && p.leadHours > 0) return false;
        return true;
      }),
    [products, activeCategory, activeOccasion, egglessOnly, vegOnly, sameDayOnly],
  );

  const showBoxBuilder =
    shop.boxes.length > 0 &&
    (activeCategory === 'all' || activeCategory === 'boxes' || displayOpenBox !== null || Boolean(initialBox));

  const handleAddToBox = (product: Product) => {
    const matchingBox = shop.boxes.find((b) => b.group === product.boxGroup) ?? shop.boxes[0];
    if (!matchingBox) return;
    if (!tray.openBox || tray.openBox.boxId !== matchingBox.id) {
      const sizeToStart = matchingBox.id === selectedBoxId ? selectedSize : matchingBox.sizes[0]?.size ?? 4;
      setSelectedBoxId(matchingBox.id);
      setSelectedSize(sizeToStart);
      tray.startBox(matchingBox.id, sizeToStart);
    }
    tray.addToBox(product.id);
    pushToast(`Added ${product.name} to box`, 'info');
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
        onCategoryChange={setActiveCategory}
        onOccasionChange={setActiveOccasion}
        onToggleEggless={() => setEgglessOnly((v) => !v)}
        onToggleVeg={() => setVegOnly((v) => !v)}
        onToggleSameDay={() => setSameDayOnly((v) => !v)}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-8 lg:col-span-8">
          {showBoxBuilder && (
            <BoxBuilder
              boxes={shop.boxes}
              products={products}
              openBox={displayOpenBox}
              selectedBoxId={selectedBoxId}
              selectedSize={selectedSize}
              onSelectBoxSize={(boxId, size) => {
                setSelectedBoxId(boxId);
                setSelectedSize(size);
                tray.startBox(boxId, size);
              }}
              onAddToBox={(productId) => {
                if (!tray.openBox || tray.openBox.boxId !== selectedBoxId) {
                  tray.startBox(selectedBoxId, selectedSize);
                }
                tray.addToBox(productId);
              }}
              onRemoveSlot={tray.removeBoxSlot}
              onFillBoxWith={(productId, size) => {
                if (!tray.openBox || tray.openBox.boxId !== selectedBoxId) tray.startBox(selectedBoxId, size);
                tray.fillBoxWith(productId, size);
              }}
              onCommitBox={(pricePaise) => {
                tray.commitBox(pricePaise);
                pushToast('Box added to tray', 'success');
              }}
              onDiscardBox={tray.discardOpenBox}
            />
          )}

          {filteredProducts.length === 0 ? (
            <div className="rounded-[var(--radius-card)] border border-dashed border-ink/20 bg-butter/30 p-8 text-center">
              <p className="text-sm font-medium text-ink">No bakes match those filters.</p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  setActiveOccasion('all');
                  setEgglessOnly(false);
                  setVegOnly(false);
                  setSameDayOnly(false);
                }}
                className="mt-3 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div data-testid="product-grid" className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  shopSlug={shop.slug}
                  product={product}
                  simpleQty={simpleQtyById.get(product.id) ?? 0}
                  onAddSimple={(item) => {
                    tray.addSimple(item);
                    pushToast(`Added ${item.name}`, 'success');
                  }}
                  onSetSimpleQty={(id, qty) => tray.setSimpleQty(id, qty, product.pricePaise)}
                  onOpenOptions={setSheetProduct}
                  onAddToBox={handleAddToBox}
                />
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4">
          <TrayPanel
            shop={shop}
            products={products}
            lines={displayLines}
            openBox={displayOpenBox}
            checkoutState={checkoutState}
            takingOrders={takingOrders}
            onSetSimpleQty={tray.setSimpleQty}
            onRemoveLine={tray.removeLine}
            onClearTray={tray.clearTray}
            onCheckout={() => setCheckoutOpen(true)}
          />
        </div>
      </div>

      <MobileTrayBar
        shop={shop}
        products={products}
        lines={displayLines}
        openBox={displayOpenBox}
        checkoutState={checkoutState}
        takingOrders={takingOrders}
        onSetSimpleQty={tray.setSimpleQty}
        onRemoveLine={tray.removeLine}
        onClearTray={tray.clearTray}
        onCheckout={() => setCheckoutOpen(true)}
      />

      <ProductSheet
        product={sheetProduct}
        onClose={() => setSheetProduct(null)}
        onConfirm={(product, choices, qty) => {
          tray.addOptionsLine(product, choices, qty);
          setSheetProduct(null);
          pushToast(`Added ${product.name} to tray`, 'success');
        }}
      />

      {/* Task 7 mounts CheckoutModal into this checkoutOpen slot */}
      {checkoutOpen && (
        <div
          data-testid="checkout-slot"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCheckoutOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Checkout"
            className="w-full max-w-md rounded-[var(--radius-modal)] border border-ink/15 bg-cream p-6 shadow-[var(--shadow-warm)]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-ink">Checkout</h2>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="Close checkout"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm text-ink/75">Your tray is ready for checkout.</p>
          </div>
        </div>
      )}
    </div>
  );
}
