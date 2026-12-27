'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, MessageCircle } from 'lucide-react';
import { formatInr } from '@/lib/format';
import {
  isValidUpiReference,
  maskUpiReference,
  MAX_PAYER_NAME,
  nextPaymentFor,
  normalizeUpiReference,
  REPORT_ERROR_MESSAGES,
  reportBlockFor,
} from '@/lib/payment-report';
import { getOrderRepository } from '@/lib/repo';
import { toWhatsAppNumber } from '@/lib/phone';
import type { Order, ShopConfig } from '@/lib/types';

interface PaymentReportCardProps {
  shop: ShopConfig;
  order: Order;
  /** The order's private link token (`?k=`). */
  accessToken: string;
  /** The saved order, with its waiting report. */
  onReported: (order: Order) => void;
}

/** The yellow note while the baker checks a reported payment. */
export function PaymentReportWaiting({ order, onFix }: { order: Order; onFix?: () => void }) {
  const report = order.paymentReport;
  if (!report || report.state !== 'waiting') return null;
  return (
    <div
      data-testid="payment-report-waiting"
      className="space-y-2 rounded-[var(--radius-card)] border border-ink/15 bg-butter/60 p-5 text-xs text-ink/85"
    >
      <div className="flex items-start gap-2.5">
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        <div>
          <p className="font-semibold text-ink">
            {formatInr(report.amountPaise)} reported · Ref {maskUpiReference(report.reference)}
          </p>
          <p className="mt-1">
            The baker will check their bank app and confirm. Your order shows as paid once they do.
          </p>
        </div>
      </div>
      {onFix && (
        <button
          type="button"
          onClick={onFix}
          className="text-xs font-semibold text-ink underline underline-offset-2 hover:text-accent"
        >
          Fix the reference
        </button>
      )}
    </div>
  );
}

/**
 * "I've paid, tell the baker": after paying by UPI, the customer types the 12-digit UPI reference
 * from their payment app. The baker checks it in their own bank app; nothing is marked paid until
 * they do (lib/payment-report.ts).
 */
export function PaymentReportCard({ shop, order, accessToken, onReported }: PaymentReportCardProps) {
  const waiting = order.paymentReport?.state === 'waiting';
  const [open, setOpen] = useState(false);
  const [reference, setReference] = useState('');
  const [payerName, setPayerName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const block = reportBlockFor(order);
  const notFound = order.paymentReport?.state === 'not_found';
  const { amountPaise } = nextPaymentFor(order);

  if (waiting && !open) {
    return (
      <PaymentReportWaiting
        order={order}
        onFix={
          block
            ? undefined
            : () => {
                setReference(order.paymentReport?.reference ?? '');
                setPayerName(order.paymentReport?.payerName ?? '');
                setOpen(true);
              }
        }
      />
    );
  }

  if (block === 'not_payable') return null;

  const whatsappLink = `https://wa.me/${toWhatsAppNumber(shop.whatsapp)}?text=${encodeURIComponent(
    `Hi, about my payment for order ${order.code}`,
  )}`;

  if (block) {
    return (
      <div
        data-testid="payment-report-closed"
        className="space-y-3 rounded-[var(--radius-card)] border border-accent/35 bg-accent/10 p-5 text-xs text-accent-ink"
      >
        <p className="font-semibold">{REPORT_ERROR_MESSAGES[block]}</p>
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-success px-4 py-2 text-xs font-semibold text-cream"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Message {shop.name}
        </a>
      </div>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const cleaned = normalizeUpiReference(reference);
    if (!isValidUpiReference(cleaned)) {
      setError(REPORT_ERROR_MESSAGES.bad_reference);
      return;
    }
    setSending(true);
    setError(null);
    try {
      const saved = await getOrderRepository().reportPayment(shop.slug, order.code, accessToken, {
        reference: cleaned,
        payerName: payerName.trim() || undefined,
      });
      setOpen(false);
      onReported(saved);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-3 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-5 text-xs">
      {notFound && !open && (
        <p data-testid="payment-report-not-found" role="status" className="font-semibold text-accent-ink">
          The baker couldn&apos;t find this payment. Check the reference in your payment app, or message
          them on WhatsApp.
        </p>
      )}

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-ink/25 bg-cream px-5 py-3 text-sm font-semibold text-ink hover:border-ink"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          I&apos;ve paid, tell the baker
        </button>
      ) : (
        <form onSubmit={submit} className="space-y-3" noValidate>
          <h2 className="font-heading text-sm font-semibold text-ink">Tell the baker you&apos;ve paid</h2>
          <p className="text-ink/80">
            Amount: <span className="font-semibold text-ink">{formatInr(amountPaise)}</span>
          </p>
          <div>
            <label htmlFor="payment-reference" className="mb-1 block text-xs font-semibold text-ink">
              UPI reference (12 digits)
            </label>
            <input
              id="payment-reference"
              inputMode="numeric"
              autoComplete="off"
              maxLength={20}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="4021 3345 9012"
              className="w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3 py-2 font-mono text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-ink/70">
              Your payment app shows it on the payment&apos;s success screen or in your history, often as
              &ldquo;UPI Ref No.&rdquo; or &ldquo;UTR&rdquo;.
            </p>
          </div>
          <div>
            <label htmlFor="payment-payer" className="mb-1 block text-xs font-semibold text-ink">
              Name on the account you paid from (optional)
            </label>
            <input
              id="payment-payer"
              autoComplete="name"
              maxLength={MAX_PAYER_NAME}
              value={payerName}
              onChange={(e) => setPayerName(e.target.value)}
              className="w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
            />
          </div>
          {error && (
            <p role="alert" className="text-xs font-semibold text-accent">
              {error}
            </p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={sending}
              className="flex-1 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-cream transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {sending ? 'Sending…' : 'Send to the baker'}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setError(null);
              }}
              className="rounded-full px-4 py-2.5 text-xs font-semibold text-ink/75 hover:text-ink"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
