'use client';

import { useMemo } from 'react';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { formatKm, maxDeliveryKm, offersDelivery } from '@/lib/delivery';
import { formatInr } from '@/lib/format';
import { itemName, summarizeOptionChoices } from '@/lib/tray-format';
import type { CheckoutCheck, OpenBoxState } from '@/lib/tray-store';
import type { Product, ShopConfig, TrayLine } from '@/lib/types';
import { LeadTimeNote } from '@/components/menu/LeadTimeNote';

interface TrayContentsProps {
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
  soldOutProductIdsByDay?: Record<string, string[]>;
  actionLabel?: string;
}

/**
 * Shared order-ledger basket rendered inside desktop TrayPanel and mobile review sheet.
 */
export function TrayContents({
  shop,
  products,
  lines,
  openBox,
  checkoutState,
  takingOrders,
  onSetSimpleQty,
  onRemoveLine,
  onClearTray,
  onCheckout,
  soldOutProductIdsByDay,
  actionLabel,
}: TrayContentsProps) {
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const boxMap = useMemo(() => new Map(shop.boxes.map((b) => [b.id, b])), [shop.boxes]);
  const subtotalPaise = lines.reduce((sum, line) => sum + line.pricePaise, 0);
  const canSubmit = checkoutState.ok && takingOrders;
  const blockedReason = !takingOrders
    ? 'Orders paused'
    : !checkoutState.ok
      ? checkoutState.reason
      : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-ink/10 pb-3">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-accent" aria-hidden="true" />
          <h2 className="font-heading text-base font-semibold text-ink">Your basket</h2>
        </div>
        {(lines.length > 0 || openBox) && (
          <button
            type="button"
            onClick={onClearTray}
            className="inline-flex min-h-11 min-w-11 items-center justify-center text-xs font-medium text-ink/70 underline-offset-2 hover:text-accent hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {openBox && (
        <div className="rounded-[var(--radius-tile)] border border-accent/35 bg-accent/10 px-3.5 py-2.5 text-xs text-ink">
          <p className="font-semibold tabular-nums">
            Box: {openBox.slots.filter(Boolean).length} of {openBox.size}
          </p>
          <p className="mt-0.5 text-ink/80">
            {openBox.slots.some((s) => s === null)
              ? checkoutState.reason
              : 'Your box is full. Tap "Add box to basket".'}
          </p>
        </div>
      )}

      {lines.length === 0 ? (
        <p className="rounded-[var(--radius-tile)] border border-dashed border-ink/18 bg-butter/30 px-3.5 py-6 text-center text-xs leading-relaxed text-ink/75">
          Your basket is empty. Add bakes, cakes, or build a custom box.
        </p>
      ) : (
        <ul className="divide-y divide-ink/10">
          {lines.map((line, index) => {
            if (line.type === 'box') {
              const boxDef = boxMap.get(line.boxId);
              return (
                <li key={`box-${index}`} className="flex items-start justify-between gap-2 py-3">
                  <div className="min-w-0 text-xs">
                    <p className="font-semibold text-ink">
                      {line.name ?? boxDef?.name ?? 'Custom Box'} (Box of {line.size})
                    </p>
                    <p className="mt-0.5 text-ink/70">
                      {line.items
                        .map((item) => `${item.qty}× ${itemName(item.productId, item.name, productMap)}`)
                        .join(', ')}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs font-bold tabular-nums text-ink">{formatInr(line.pricePaise)}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveLine(index)}
                      aria-label="Remove box from basket"
                      className="hit-area p-1 text-ink/50 hover:text-accent"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            }

            const product = productMap.get(line.productId);
            const displayName = itemName(line.productId, line.name, productMap);
            const summary =
              line.type === 'options' ? summarizeOptionChoices(product, line.choices) : '';

            return (
              <li key={`${line.productId}-${index}`} className="flex items-start justify-between gap-2 py-3">
                <div className="min-w-0 text-xs">
                  <p className="font-semibold text-ink">{displayName}</p>
                  {summary && <p className="mt-0.5 text-ink/70">{summary}</p>}
                  {line.type === 'simple' ? (
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded-[var(--radius-button)] border border-ink/15">
                      <button
                        type="button"
                        onClick={() => onSetSimpleQty(line.productId, line.qty - 1)}
                        aria-label={`Decrease ${displayName}`}
                        className="hit-area inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-tile)] hover:text-accent"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <span className="min-w-5 text-center text-xs font-semibold tabular-nums">{line.qty}</span>
                      <button
                        type="button"
                        onClick={() => onSetSimpleQty(line.productId, line.qty + 1)}
                        aria-label={`Increase ${displayName}`}
                        className="hit-area inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-tile)] hover:text-accent"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <p className="mt-0.5 text-ink/70 tabular-nums">Qty {line.qty}</p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs font-bold tabular-nums text-ink">{formatInr(line.pricePaise)}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveLine(index)}
                    aria-label={`Remove ${displayName}`}
                    className="hit-area p-1 text-ink/50 hover:text-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <LeadTimeNote shop={shop} products={products} lines={lines} soldOutProductIdsByDay={soldOutProductIdsByDay} />

      <div className="space-y-1.5 border-t border-ink/10 pt-3 text-xs">
        <div className="flex items-center justify-between text-sm font-bold text-ink">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatInr(subtotalPaise)}</span>
        </div>
        {/* Nothing to say when the shop only does pickup, or delivers with no minimum. */}
        {maxDeliveryKm(shop) !== undefined && offersDelivery(shop) && (
          <p data-testid="delivery-range" className="text-ink/70">
            Delivers within {formatKm(maxDeliveryKm(shop) ?? 0)} of {shop.area}.
          </p>
        )}
        {offersDelivery(shop) && shop.minDeliveryOrderPaise > 0 && (
          <p className="text-ink/70">
            {subtotalPaise > 0 && subtotalPaise < shop.minDeliveryOrderPaise
              ? `Add ${formatInr(shop.minDeliveryOrderPaise - subtotalPaise)} more for delivery (pickup has no minimum).`
              : `Delivery min ${formatInr(shop.minDeliveryOrderPaise)} · Pickup has no minimum.`}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <button
          type="button"
          disabled={!canSubmit}
          onClick={onCheckout}
          className="min-h-11 w-full rounded-[var(--radius-button)] bg-ink px-5 py-3 text-sm font-semibold text-cream transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {actionLabel ?? 'Check out'}
        </button>
        {blockedReason && (
          <p className="text-center text-xs font-medium text-accent">{blockedReason}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Desktop sticky advance-order rail.
 */
export function TrayPanel(props: TrayContentsProps) {
  return (
    <aside
      data-testid="tray-panel"
      className="hidden rounded-[var(--radius-card)] border border-ink/15 bg-cream p-5 shadow-[var(--shadow-warm)] lg:sticky lg:top-24 lg:block"
    >
      <TrayContents {...props} />
    </aside>
  );
}
