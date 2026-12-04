'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';

interface CheckoutPlaceholderDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Placeholder checkout dialog slot for Task 7's CheckoutModal, supporting backdrop and Escape close.
 */
export function CheckoutPlaceholderDialog({ open, onClose }: CheckoutPlaceholderDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      data-testid="checkout-slot"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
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
            onClick={onClose}
            aria-label="Close checkout"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3 text-sm text-ink/75">Your tray is ready for checkout.</p>
      </div>
    </div>
  );
}
