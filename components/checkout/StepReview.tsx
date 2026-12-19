'use client';

import { useMemo } from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { recalculateOrderTotals } from '@/lib/pricing';
import { advanceFor } from '@/lib/advance';
import { formatInr } from '@/lib/format';
import type { Product, ShopConfig, TrayLine } from '@/lib/types';
import { OrderLinesReceipt } from '@/components/checkout/OrderLinesReceipt';
import type { StepHowValues } from '@/components/checkout/StepHow';
import type { StepWhoValues } from '@/components/checkout/StepWho';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { SHEET_ACTIONS } from '@/components/checkout/sheet';

interface StepReviewProps {
  shop: ShopConfig;
  products: Product[];
  lines: TrayLine[];
  how: StepHowValues;
  who: StepWhoValues;
  dateLabel: string;
  slotLabel: string;
  takingOrders: boolean;
  submitting: boolean;
  submitError: string | null;
  /** Whether the cancellation-policy tick is ticked (only used when the shop has a policy). */
  policyAccepted?: boolean;
  onPolicyChange?: (accepted: boolean) => void;
  onBack: () => void;
  onPlaceOrder: () => void;
}

/**
 * Checkout Step 3: canonical total verification, itemized summary, and order submission.
 */
export function StepReview({
  shop,
  products,
  lines,
  how,
  who,
  dateLabel,
  slotLabel,
  takingOrders,
  submitting,
  submitError,
  policyAccepted = false,
  onPolicyChange,
  onBack,
  onPlaceOrder,
}: StepReviewProps) {
  const totals = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: recalculateOrderTotals(
          shop,
          products,
          lines,
          how.method,
          how.method === 'delivery' ? how.zone : undefined,
        ),
      };
    } catch (err) {
      return {
        ok: false as const,
        message: err instanceof Error ? err.message : 'Unable to calculate order totals',
      };
    }
  }, [shop, products, lines, how.method, how.zone]);

  const policy = shop.policies?.cancellation;
  const needsTick = Boolean(policy) && !policyAccepted;

  const zoneLabel =
    how.method === 'delivery'
      ? shop.deliveryZones.find((z) => z.id === how.zone)?.label ?? how.zone
      : undefined;

  return (
    <div className="space-y-4">
      <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-butter/35 p-3.5 text-xs text-ink">
        <p className="font-semibold">
          {how.method === 'delivery' ? `Delivery · ${zoneLabel}` : `Pickup · ${shop.area}`}
        </p>
        <p className="mt-0.5 text-ink/80">
          {dateLabel} · {slotLabel}
        </p>
        {how.method === 'delivery' && (
          <p className="mt-1 text-ink/75">
            {how.address}
            {how.landmark ? ` (Landmark: ${how.landmark})` : ''}
          </p>
        )}
        <p className="mt-1.5 border-t border-ink/10 pt-1.5 text-ink/80">
          {who.customerName} · {who.whatsapp}
          {who.instagram ? ` · ${who.instagram}` : ''}
        </p>
        {who.note.trim() && <p className="mt-1 text-ink/75">Note: {who.note.trim()}</p>}
      </div>

      {totals.ok ? (
        <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-3.5">
          <OrderLinesReceipt
            shop={shop}
            products={products}
            lines={totals.data.lines}
            subtotalPaise={totals.data.subtotalPaise}
            deliveryPaise={totals.data.deliveryPaise}
            totalPaise={totals.data.totalPaise}
            deliveryLabel={zoneLabel}
          />
        </div>
      ) : (
        <div className="rounded-[var(--radius-tile)] border border-accent/40 bg-accent/10 p-3 text-xs text-accent-ink">
          {totals.message}
        </div>
      )}

      {totals.ok && <AdvanceNote shop={shop} totalPaise={totals.data.totalPaise} method={how.method} />}

      {!policy && (
        <p className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream px-3 py-2.5 text-xs text-ink/80">
          This baker hasn&apos;t added a cancellation and refund policy yet. Please ask them on WhatsApp before you pay
          an advance.
        </p>
      )}

      {policy && (
        <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream px-3 py-2.5 text-xs text-ink">
          <p className="font-semibold">Cancellation policy</p>
          <p className="mt-1 whitespace-pre-line text-ink/80">{policy}</p>
          <label className="mt-2 flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={policyAccepted}
              onChange={(e) => onPolicyChange?.(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-ink)]"
            />
            I agree to this cancellation policy
          </label>
        </div>
      )}

      {!takingOrders && (
        <div className="flex items-start gap-2 rounded-[var(--radius-tile)] border border-accent/40 bg-accent/10 px-3 py-2.5 text-xs font-medium text-accent-ink">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Orders are currently paused by the kitchen. Please check back soon or message us on WhatsApp.</p>
        </div>
      )}

      {submitError && <p className="text-xs font-medium text-accent">{submitError}</p>}

      <LegalLinks lead="By placing this order you agree to the" className="text-[11px] text-ink/70" />

      <div data-testid="sheet-actions" className={`flex items-center gap-3 ${SHEET_ACTIONS}`}>
        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold text-ink hover:bg-butter disabled:opacity-50"
        >
          Back
        </button>
        <button
          type="button"
          disabled={!takingOrders || !totals.ok || submitting || needsTick}
          onClick={onPlaceOrder}
          className="flex-1 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
        >
          {submitting ? 'Placing order…' : 'Place order'}
        </button>
      </div>
    </div>
  );
}

/** What to pay and when: the advance by UPI once the baker confirms, the rest at pickup or delivery. */
function AdvanceNote({ shop, totalPaise, method }: { shop: ShopConfig; totalPaise: number; method: 'pickup' | 'delivery' }) {
  const { advancePaise, balancePaise } = advanceFor(shop, totalPaise);
  const handover = method === 'delivery' ? 'delivery' : 'pickup';
  return (
    <div
      data-testid="advance-note"
      className="flex items-start gap-2 rounded-[var(--radius-tile)] border border-ink/10 bg-primary/35 px-3 py-2.5 text-xs text-ink"
    >
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
      <div>
        {advancePaise > 0 ? (
          <p className="font-semibold">
            Advance {formatInr(advancePaise)} by UPI · balance {formatInr(balancePaise)} at {handover}
          </p>
        ) : (
          <p className="font-semibold">Pay {formatInr(totalPaise)} by UPI</p>
        )}
        <p className="mt-0.5 text-ink/80">
          Nothing to pay now. Once {shop.name} confirms your slot, you get a UPI link for the exact amount on WhatsApp
          and on your order page.
        </p>
      </div>
    </div>
  );
}
