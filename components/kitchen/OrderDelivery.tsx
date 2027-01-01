'use client';

import { useState } from 'react';
import { ExternalLink, Store, Truck, TriangleAlert } from 'lucide-react';
import { pushToast } from '@/components/ui/ToastStack';
import { formatKm, mapsLinkFor } from '@/lib/delivery';
import { deliveryFeeBlock } from '@/lib/delivery-fee';
import { formatInr } from '@/lib/format';
import { feeToPaise } from '@/lib/money-input';
import { getOrderRepository } from '@/lib/repo';
import type { Order, ShopConfig } from '@/lib/types';

/**
 * Where an order goes, on its kitchen card: the address with pincode, the distance, an
 * "Open in Maps" link for the customer's pin, a warning when the pin and pincode are far apart,
 * and, while the order is new, the delivery fee box (required when the fee is waiting).
 */
export function OrderDelivery({ shop, order }: { shop: ShopConfig; order: Order }) {
  if (order.method !== 'delivery') {
    return (
      <p className="flex items-start gap-2 rounded-[var(--radius-tile)] bg-[#FFF6E6] px-3.5 py-2.5 text-sm text-ink/85">
        <Store className="mt-0.5 h-4 w-4 flex-none text-[#7A5200]" aria-hidden="true" />
        <span>Pickup · {shop.area}</span>
      </p>
    );
  }

  const zoneLabel =
    order.distanceKm === undefined && order.zone
      ? (shop.deliveryZones.find((z) => z.id === order.zone)?.label ?? order.zone)
      : undefined;
  const where = order.distanceKm !== undefined ? formatKm(order.distanceKm) : zoneLabel;

  return (
    <div className="space-y-2 rounded-[var(--radius-tile)] bg-[#FFF6E6] px-3.5 py-2.5 text-sm text-ink/85">
      <p className="flex items-start gap-2">
        <Truck className="mt-0.5 h-4 w-4 flex-none text-[#7A5200]" aria-hidden="true" />
        <span>
          Delivery{where ? ` · ${where}` : ''}
          {order.address ? ` — ${order.address}` : ''}
          {order.pincode ? `, ${order.pincode}` : ''}
          {order.landmark ? ` (Landmark: ${order.landmark})` : ''}
        </span>
      </p>
      {order.deliveryPin && (
        <a
          href={mapsLinkFor(order.deliveryPin)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-sm font-semibold underline"
        >
          Open the customer&apos;s pin in Maps
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      )}
      {order.pincodeOffKm !== undefined && (
        <p data-testid="pincode-mismatch" className="flex items-start gap-1.5 font-medium text-[#8A3B12]">
          <TriangleAlert className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
          The pin is about {formatKm(order.pincodeOffKm)} from pincode {order.pincode}. Check the address with the
          customer before you confirm.
        </p>
      )}
      <DeliveryFeeBox slug={shop.slug} order={order} />
    </div>
  );
}

/** The baker sets (or changes) the delivery fee while the order is new. */
function DeliveryFeeBox({ slug, order }: { slug: string; order: Order }) {
  const [text, setText] = useState(order.deliveryFeePending ? '' : String(order.deliveryPaise / 100));
  const [busy, setBusy] = useState(false);
  if (deliveryFeeBlock(order)) return null;
  const pending = order.deliveryFeePending === true;

  const save = async () => {
    const fee = feeToPaise(text);
    if ('error' in fee) {
      pushToast(`Delivery fee: ${fee.error}`, 'accent');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      await getOrderRepository().setOrderDeliveryFee(slug, order.id, fee.paise);
      pushToast(`Delivery fee set to ${formatInr(fee.paise)}`, 'success');
    } catch (e) {
      pushToast(e instanceof Error ? e.message : 'Could not set the fee', 'accent');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5 border-t border-ink/10 pt-2">
      {pending && (
        <p data-testid="fee-pending" className="font-semibold text-ink">
          Set the delivery fee before you confirm.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`fee-${order.id}`} className="text-sm">
          Delivery fee (₹)
        </label>
        <input
          id={`fee-${order.id}`}
          inputMode="numeric"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-24 rounded-lg border border-ink/20 bg-white px-2 py-2 text-sm"
        />
        <button type="button" disabled={busy} onClick={() => void save()} className="k-btn-quiet min-h-11 px-4 text-sm">
          {pending ? 'Set fee' : 'Change fee'}
        </button>
      </div>
    </div>
  );
}
