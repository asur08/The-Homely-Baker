'use client';

import { useT } from '@/components/i18n/LanguageProvider';
import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useToastStore } from '@/components/ui/ToastStack';
import { isOutageError } from '@/lib/api-error';
import { calculateEarliestDates } from '@/lib/lead-time';
import { getOrderRepository } from '@/lib/repo';
import { CheckoutInputSchema } from '@/lib/schemas';
import { slotsFromCounts } from '@/lib/slots';
import { normalizeIndianPhone } from '@/lib/tray-format';
import type { Order, Product, ShopConfig, TrayLine } from '@/lib/types';
import { StepHow, type StepHowValues } from '@/components/checkout/StepHow';
import { StepReview } from '@/components/checkout/StepReview';
import { StepWho, type StepWhoValues } from '@/components/checkout/StepWho';
import { EMPTY_REMINDER, reminderFromDraft } from '@/components/checkout/ReminderFields';
import { SuccessView } from '@/components/checkout/SuccessView';
import { WhatsAppBackup } from '@/components/checkout/WhatsAppBackup';
import type { BackupOrderDraft } from '@/lib/whatsapp';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  shop: ShopConfig;
  products: Product[];
  lines: TrayLine[];
  takingOrders: boolean;
  onClearTray: () => void;
  /** Products the baker marked sold out, by IST date. */
  soldOutProductIdsByDay?: Record<string, string[]>;
}

const STEP_TITLES = ['stepHow', 'stepWho', 'stepReview'] as const;

/**
 * Esc-closable 3-step no-account checkout modal saving orders before WhatsApp confirmation.
 */
export function CheckoutModal({
  open,
  onClose,
  shop,
  products,
  lines,
  takingOrders,
  onClearTray,
  soldOutProductIdsByDay,
}: CheckoutModalProps) {
  const t = useT();
  const [step, setStepValue] = useState<1 | 2 | 3>(1);
  // Which way the last step change went, so the next step slides in from the right side.
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const setStep = (next: 1 | 2 | 3) => {
    setDirection(next > step ? 'forward' : 'back');
    setStepValue(next);
  };
  /** Booked places per slot, for the date they were fetched for. */
  const [booked, setBooked] = useState<{ date: string; bySlot: Record<string, number> } | null>(null);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  /** Set when our order system is down: the order to send by WhatsApp instead. */
  const [backupDraft, setBackupDraft] = useState<BackupOrderDraft | null>(null);
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [how, setHow] = useState<StepHowValues>({
    method: 'pickup',
    zone: shop.deliveryZones[0]?.id ?? '',
    address: '',
    landmark: '',
    fulfilDate: '',
    slotId: shop.slots[0]?.id ?? '',
  });
  const [who, setWho] = useState<StepWhoValues>({
    customerName: '',
    whatsapp: '',
    instagram: '',
    note: '',
    reminder: EMPTY_REMINDER,
  });

  const subtotalPaise = useMemo(() => lines.reduce((sum, l) => sum + l.pricePaise, 0), [lines]);
  const leadTime = useMemo(
    () => calculateEarliestDates({ config: shop, products, lines, soldOutProductIdsByDay }),
    [shop, products, lines, soldOutProductIdsByDay],
  );

  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!justOpened) return;
    setStepValue(1);
    setDirection('forward');
    // Menu messages ("Box added…") would sit on top of the sheet: clear them.
    useToastStore.setState({ toasts: [] });
    setCreatedOrder(null);
    setSubmitting(false);
    setSubmitError(null);
    setBackupDraft(null);
    setHow((prev) => ({
      ...prev,
      method: 'pickup',
      zone: prev.zone || shop.deliveryZones[0]?.id || '',
      fulfilDate: leadTime.earliestDate ?? '',
    }));
  }, [open, shop.deliveryZones, leadTime.earliestDate]);

  // While the sheet is open the page behind it stays still (scrolling moves the sheet, not the menu).
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const effectiveDate = leadTime.days.some((d) => d.date === how.fulfilDate && d.enabled)
    ? how.fulfilDate
    : (leadTime.earliestDate ?? '');

  // Counts only: in live mode customers cannot read the shop's orders.
  useEffect(() => {
    if (!open || !effectiveDate) return;
    let active = true;
    const repo = getOrderRepository();
    const sync = () => {
      repo
        .getAvailability(shop.slug, effectiveDate)
        .then((a) => active && setBooked({ date: effectiveDate, bySlot: a.bookedBySlot }))
        .catch(() => {});
    };
    sync();
    const unsubscribe = repo.subscribe(shop.slug, sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [open, shop.slug, effectiveDate]);

  const slots = useMemo(
    () =>
      effectiveDate
        ? slotsFromCounts(shop, booked?.date === effectiveDate ? booked.bySlot : {})
        : [],
    [shop, booked, effectiveDate],
  );
  const effectiveSlotId =
    slots.find((s) => s.id === how.slotId && !s.full)?.id ?? slots.find((s) => !s.full)?.id ?? '';

  const effectiveHow: StepHowValues = {
    ...how,
    method:
      subtotalPaise < shop.minDeliveryOrderPaise || shop.deliveryZones.length === 0
        ? 'pickup'
        : how.method,
    fulfilDate: effectiveDate,
    slotId: effectiveSlotId,
  };

  if (!open) return null;

  const handlePlaceOrder = async () => {
    if (!takingOrders || submitting) return;
    const parsed = CheckoutInputSchema.safeParse({
      customerName: who.customerName,
      whatsapp: normalizeIndianPhone(who.whatsapp),
      instagram: who.instagram.trim() || undefined,
      note: who.note.trim() || undefined,
      method: effectiveHow.method,
      zone: effectiveHow.method === 'delivery' ? effectiveHow.zone : undefined,
      address: effectiveHow.method === 'delivery' ? effectiveHow.address : undefined,
      landmark: effectiveHow.method === 'delivery' ? effectiveHow.landmark || undefined : undefined,
      fulfilDate: effectiveHow.fulfilDate,
      slotId: effectiveHow.slotId || null,
      lines,
      policyAccepted: shop.policies?.cancellation ? policyAccepted : undefined,
      reminder: reminderFromDraft(who.reminder),
    });
    if (!parsed.success) {
      setSubmitError(parsed.error.issues[0]?.message ?? 'Please check your order details.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    setBackupDraft(null);
    try {
      const order = await getOrderRepository().createOrder(shop.slug, parsed.data);
      setCreatedOrder(order);
      onClearTray();
    } catch (err) {
      if (isOutageError(err)) {
        setSubmitError(null);
        setBackupDraft(parsed.data);
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Unable to place order right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const dateLabel =
    leadTime.days.find((d) => d.date === effectiveHow.fulfilDate)?.label ?? effectiveHow.fulfilDate;
  const slotLabel =
    shop.slots.find((s) => s.id === effectiveHow.slotId)?.label ?? effectiveHow.slotId;

  return (
    <div
      className="motion-scrim fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-modal-title"
        className="motion-sheet max-h-[92dvh] w-full max-w-lg overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-[var(--radius-modal)] border border-ink/15 bg-cream p-5 shadow-[var(--shadow-warm)] sm:rounded-[var(--radius-modal)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="checkout-modal-title" className="font-display text-2xl font-semibold text-ink">
              {createdOrder ? 'Order placed' : t(STEP_TITLES[step - 1])}
            </h2>
            {!createdOrder && <p className="mt-0.5 text-xs font-medium text-ink/75">Step {step} of 3</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink hover:bg-butter"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!createdOrder && (
          <div className="mt-3 grid grid-cols-3 gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((seg) => (
              <div
                key={seg}
                className={`h-1.5 rounded-full transition-colors duration-500 ${seg <= step ? 'bg-accent' : 'bg-ink/15'}`}
              />
            ))}
          </div>
        )}

        <div
          key={createdOrder ? 'done' : step}
          data-direction={direction}
          className={`mt-5 ${createdOrder ? 'motion-rise' : 'motion-step'}`}
        >
          {createdOrder ? (
            <SuccessView shop={shop} products={products} order={createdOrder} onClose={onClose} />
          ) : step === 1 ? (
            <StepHow
              shop={shop}
              subtotalPaise={subtotalPaise}
              leadTime={leadTime}
              slots={slots}
              values={effectiveHow}
              onChange={(patch) => setHow((prev) => ({ ...prev, ...patch }))}
              onNext={() => setStep(2)}
            />
          ) : step === 2 ? (
            <StepWho
              shopName={shop.name}
              fulfilDate={effectiveHow.fulfilDate}
              values={who}
              onChange={(patch) => setWho((prev) => ({ ...prev, ...patch }))}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
            />
          ) : (
            <StepReview
              shop={shop}
              products={products}
              lines={lines}
              how={effectiveHow}
              who={who}
              dateLabel={dateLabel}
              slotLabel={slotLabel}
              takingOrders={takingOrders}
              submitting={submitting}
              submitError={submitError}
              onBack={() => setStep(2)}
              policyAccepted={policyAccepted}
              onPolicyChange={setPolicyAccepted}
              onPlaceOrder={handlePlaceOrder}
            />
          )}
          {!createdOrder && step === 3 && backupDraft && (
            <WhatsAppBackup shop={shop} products={products} draft={backupDraft} />
          )}
        </div>
      </div>
    </div>
  );
}
