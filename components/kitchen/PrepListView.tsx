'use client';

import { useMemo } from 'react';
import { Printer } from 'lucide-react';
import type { Order, Product } from '@/lib/types';
import { ProductVisual } from '@/components/ui/ProductVisual';

interface PrepListViewProps {
  orders: Order[];
  products: Product[];
}

/**
 * Aggregated kitchen bake/prep list with item-tinted horizontal bars matching the video reference.
 */
export function PrepListView({ orders, products }: PrepListViewProps) {
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const { counts, customLines } = useMemo(() => {
    const map = new Map<string, number>();
    const names = new Map<string, string>();
    const cakes: { code: string; name: string; note: string; qty: number }[] = [];

    for (const order of orders) {
      if (order.status === 'cancelled' || order.status === 'handed') continue;
      if (order.lines.length === 0) {
        cakes.push({
          code: order.code,
          name: 'Custom enquiry cake',
          note: order.note ?? 'See WhatsApp quote',
          qty: 1,
        });
        continue;
      }
      for (const line of order.lines) {
        if (line.type === 'box') {
          for (const item of line.items) {
            map.set(item.productId, (map.get(item.productId) ?? 0) + item.qty);
            if (item.name) names.set(item.productId, item.name);
          }
        } else if (line.type === 'simple') {
          map.set(line.productId, (map.get(line.productId) ?? 0) + line.qty);
          if (line.name) names.set(line.productId, line.name);
        } else {
          const prod = productMap.get(line.productId);
          cakes.push({
            code: order.code,
            name: line.name ?? prod?.name ?? line.productId,
            note: order.note ?? Object.values(line.choices).filter(Boolean).join(' · '),
            qty: line.qty,
          });
        }
      }
    }

    const sorted = Array.from(map.entries())
      .map(([productId, qty]) => ({
        productId,
        qty,
        product: productMap.get(productId),
        name: productMap.get(productId)?.name ?? names.get(productId) ?? productId,
      }))
      .sort((a, b) => b.qty - a.qty);

    return { counts: sorted, customLines: cakes };
  }, [orders, productMap]);

  const maxQty = Math.max(1, ...counts.map((c) => c.qty));

  return (
    <section
      data-testid="prep-list-view"
      className="space-y-4 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">Bake &amp; prep list</h2>
          <p className="text-xs text-ink/75">
            Active items across New, Confirmed, Preparing, and Ready orders
          </p>
        </div>
        <button
          type="button"
          onClick={() => typeof window !== 'undefined' && window.print()}
          className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-butter/50 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-butter print:hidden"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Print</span>
        </button>
      </div>

      {counts.length === 0 && customLines.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink/15 py-8 text-center text-xs text-ink/75">
          No open items to prep for this filter.
        </p>
      ) : (
        <div className="space-y-3">
          {counts.map(({ productId, qty, product, name }) => {
            const pct = Math.max(10, Math.round((qty / maxQty) * 100));
            return (
              <div key={productId} className="grid grid-cols-12 items-center gap-3">
                <div className="col-span-5 flex items-center gap-2.5 sm:col-span-4">
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-butter/50">
                    {product && (
                      <ProductVisual
                        name={product.name}
                        shape={product.shape}
                        bg={product.bg}
                        image={product.image}
                        withShadow={false}
                        className="h-full w-full p-0.5"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">
                      {name}
                    </p>
                    <p className="truncate text-[10px] text-ink/75">{product?.unit ?? 'units'}</p>
                  </div>
                </div>
                <div className="col-span-5 sm:col-span-7">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-ink/10">
                    <div
                      style={{
                        width: `${pct}%`,
                        backgroundColor: product?.bg ?? 'var(--c-primary)',
                      }}
                      className="h-full rounded-full transition-all duration-300"
                    />
                  </div>
                </div>
                <div className="col-span-2 text-right font-display text-sm font-bold text-ink sm:col-span-1">
                  {qty}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {customLines.length > 0 && (
        <div className="border-t border-ink/10 pt-3">
          <p className="mb-2 text-xs font-bold tracking-wide text-ink/75 uppercase">
            Individual cakes &amp; custom bakes
          </p>
          <ul className="space-y-1.5 text-xs">
            {customLines.map((c, idx) => (
              <li
                key={`${c.code}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-butter/40 px-3 py-2"
              >
                <span>
                  <strong className="text-ink">{c.code}</strong> · {c.name} (×{c.qty})
                </span>
                <span className="text-ink/70">{c.note}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
