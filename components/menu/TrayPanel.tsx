'use client';

import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { formatInr } from '@/lib/format';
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
}

function summarizeOptionChoices(
  product: Product | undefined,
  choices: Record<string, string | boolean>,
): string {
  if (!product?.options) return '';
  const parts: string[] = [];
  for (const group of product.options) {
    const val = choices[group.id];
    if (val === undefined || val === false || val === '') continue;
    if (group.type === 'single') {
      const matched = group.choices.find((c) => c.id === val);
      if (matched) parts.push(matched.label);
    } else if (group.type === 'toggle' && val === true) {
      parts.push(group.label);
    } else if (group.type === 'text' && typeof val === 'string') {
      parts.push(`"${val}"`);
    } else if (group.type === 'photo' && typeof val === 'string') {
      parts.push('Reference photo');
    }
  }
  return parts.join(' · ');
}

/**
 * Shared tray body rendered inside desktop TrayPanel and mobile review sheet.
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
}: TrayContentsProps) {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const boxMap = new Map(shop.boxes.map((b) => [b.id, b]));
  const subtotalPaise = lines.reduce((sum, line) => sum + line.pricePaise, 0);
  const canSubmit = checkoutState.ok && takingOrders;
  const blockedReason = !takingOrders
    ? 'Orders are currently paused'
    : !checkoutState.ok
      ? checkoutState.reason
      : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-accent" />
          <h2 className="font-heading text-base font-semibold text-ink">Your tray</h2>
        </div>
        {(lines.length > 0 || openBox) && (
          <button
            type="button"
            onClick={onClearTray}
            className="text-xs font-medium text-ink/65 underline-offset-2 hover:text-accent hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {openBox && (
        <div className="rounded-[var(--radius-tile)] border border-accent/35 bg-accent/10 px-3.5 py-2.5 text-xs text-ink">
          <p className="font-semibold">
            Box in progress ({openBox.slots.filter(Boolean).length}/{openBox.size})
          </p>
          <p className="mt-0.5 text-ink/80">
            {openBox.slots.some((s) => s === null)
              ? checkoutState.reason
              : 'Box full — click "Add box to tray" in the builder.'}
          </p>
        </div>
      )}

      {lines.length === 0 ? (
        <p className="rounded-[var(--radius-tile)] border border-dashed border-ink/15 bg-cream/60 px-3.5 py-5 text-center text-xs text-ink/65">
          Your tray is empty. Add bakes, cakes, or build a custom box.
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
                      {boxDef?.name ?? 'Custom Box'} (Box of {line.size})
                    </p>
                    <p className="mt-0.5 text-ink/70">
                      {line.items
                        .map((item) => `${item.qty}× ${productMap.get(item.productId)?.name ?? item.productId}`)
                        .join(', ')}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs font-bold text-ink">{formatInr(line.pricePaise)}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveLine(index)}
                      aria-label="Remove box from tray"
                      className="text-ink/50 hover:text-accent"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            }

            const product = productMap.get(line.productId);
            const summary =
              line.type === 'options' ? summarizeOptionChoices(product, line.choices) : '';

            return (
              <li key={`${line.productId}-${index}`} className="flex items-start justify-between gap-2 py-3">
                <div className="min-w-0 text-xs">
                  <p className="font-semibold text-ink">{product?.name ?? line.productId}</p>
                  {summary && <p className="mt-0.5 text-ink/70">{summary}</p>}
                  {line.type === 'simple' ? (
                    <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => onSetSimpleQty(line.productId, line.qty - 1)}
                        aria-label={`Decrease ${product?.name ?? 'item'}`}
                        className="p-0.5 hover:text-accent"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="min-w-4 text-center font-semibold">{line.qty}</span>
                      <button
                        type="button"
                        onClick={() => onSetSimpleQty(line.productId, line.qty + 1)}
                        aria-label={`Increase ${product?.name ?? 'item'}`}
                        className="p-0.5 hover:text-accent"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <p className="mt-0.5 text-ink/70">Qty {line.qty}</p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs font-bold text-ink">{formatInr(line.pricePaise)}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveLine(index)}
                    aria-label={`Remove ${product?.name ?? 'item'}`}
                    className="text-ink/50 hover:text-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <LeadTimeNote shop={shop} products={products} lines={lines} />

      <div className="space-y-1.5 border-t border-ink/10 pt-3 text-xs">
        <div className="flex items-center justify-between text-sm font-bold text-ink">
          <span>Subtotal</span>
          <span>{formatInr(subtotalPaise)}</span>
        </div>
        <p className="text-ink/70">
          {subtotalPaise > 0 && subtotalPaise < shop.minDeliveryOrderPaise
            ? `Add ${formatInr(shop.minDeliveryOrderPaise - subtotalPaise)} more for delivery (pickup has no minimum).`
            : `Delivery min ${formatInr(shop.minDeliveryOrderPaise)} · Pickup has no minimum.`}
        </p>
      </div>

      <div className="space-y-1.5">
        <button
          type="button"
          disabled={!canSubmit}
          onClick={onCheckout}
          className="w-full rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
        >
          Check out
        </button>
        {blockedReason && (
          <p className="text-center text-xs font-medium text-accent">{blockedReason}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Desktop sticky tray summary panel.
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
