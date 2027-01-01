'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useToastStore } from '@/components/ui/ToastStack';
import { SwipeSheet } from '@/components/ui/SwipeSheet';
import { isOutageError } from '@/lib/api-error';
import { offersDelivery } from '@/lib/delivery';
import { calculateEarliestDates } from '@/lib/lead-time';
import { getOrderRepository } from '@/lib/repo';
import { buildDemoOrder } from '@/lib/demo-order';
import { CheckoutInputSchema } from '@/lib/schemas';
import { slotsFromCounts } from '@/lib/slots';
import { normalizeIndianPhone } from '@/lib/phone';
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

const STEP_TITLES = ['How & when', 'Your details', 'Review & place order'] as const;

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
    address: '',
    landmark: '',
    pincode: '',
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
      fulfilDate: leadTime.earliestDate ?? '',
    }));
  }, [open, leadTime.earliestDate]);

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
      subtotalPaise < shop.minDeliveryOrderPaise || !offersDelivery(shop)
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
      address: effectiveHow.method === 'delivery' ? effectiveHow.address : undefined,
      landmark: effectiveHow.method === 'delivery' ? effectiveHow.landmark || undefined : undefined,
      pincode: effectiveHow.method === 'delivery' ? effectiveHow.pincode : undefined,
      pin: effectiveHow.method === 'delivery' ? effectiveHow.pin : undefined,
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
      // A sample storefront shows the receipt it would make, and sends nothing.
      const order = shop.demo
        ? buildDemoOrder(shop, products, parsed.data)
        : await getOrderRepository().createOrder(shop.slug, parsed.data);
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
    <SwipeSheet
      open={open}
      onClose={onClose}
      titleId="checkout-modal-title"
      title={createdOrder ? 'Order placed' : STEP_TITLES[step - 1]}
      subtitle={!createdOrder ? `Step ${step} of 3` : undefined}
      closeLabel="Close checkout"
    >
      {!createdOrder && (
        <div className="mb-4 grid grid-cols-3 gap-1.5" aria-hidden="true">
          {[1, 2, 3].map((seg) => (
            <div
              key={seg}
              className={`h-1 rounded-full transition-colors duration-300 ${seg <= step ? 'bg-accent' : 'bg-ink/15'}`}
            />
          ))}
        </div>
      )}

      <div
        key={createdOrder ? 'done' : step}
        data-lenis-prevent
        data-direction={direction}
        className={createdOrder ? 'motion-rise' : 'motion-step'}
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
            method={effectiveHow.method}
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
    </SwipeSheet>
  );
}
