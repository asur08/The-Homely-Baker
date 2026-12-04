'use client';

import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppQuoteUrl } from '@/lib/whatsapp';
import type { SaveQuoteInput } from '@/lib/repo/types';
import type { Enquiry, ShopConfig } from '@/lib/types';

interface QuoteFormProps {
  shop: ShopConfig;
  enquiry: Enquiry;
  onSaveQuote: (enquiryId: string, quote: SaveQuoteInput) => Promise<Enquiry>;
}

const INPUT_CLASS =
  'w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3 py-2 text-xs text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none';

/**
 * Compact quote editor saving integer paise and opening WhatsApp quote message.
 */
export function QuoteForm({ shop, enquiry, onSaveQuote }: QuoteFormProps) {
  const [priceRupees, setPriceRupees] = useState(
    enquiry.quotePaise !== undefined ? String(Math.round(enquiry.quotePaise / 100)) : '',
  );
  const [depositRupees, setDepositRupees] = useState(
    enquiry.depositPaise !== undefined ? String(Math.round(enquiry.depositPaise / 100)) : '',
  );
  const [quoteNote, setQuoteNote] = useState(enquiry.quoteNote ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const quoteNum = Number(priceRupees);
    if (!Number.isFinite(quoteNum) || quoteNum <= 0) {
      setError('Enter a valid quote amount in ₹.');
      return;
    }
    const quotePaise = Math.round(quoteNum * 100);

    let depositPaise: number | undefined;
    if (depositRupees.trim()) {
      const depNum = Number(depositRupees);
      if (!Number.isFinite(depNum) || depNum < 0) {
        setError('Enter a valid deposit amount in ₹.');
        return;
      }
      depositPaise = Math.round(depNum * 100);
      if (depositPaise > quotePaise) {
        setError('Deposit cannot exceed the quote amount.');
        return;
      }
    }

    setSaving(true);
    setError(null);
    try {
      const updated = await onSaveQuote(enquiry.id, {
        quotePaise,
        depositPaise,
        quoteNote: quoteNote.trim() || undefined,
      });
      const waUrl = buildWhatsAppQuoteUrl(shop, updated);
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save quote.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2.5 rounded-[var(--radius-tile)] border border-ink/10 bg-butter/35 p-3"
    >
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label htmlFor={`quote-amount-${enquiry.id}`} className="block text-[11px] font-semibold text-ink">
            Quote amount (₹)
          </label>
          <input
            id={`quote-amount-${enquiry.id}`}
            type="number"
            min={1}
            step="1"
            value={priceRupees}
            onChange={(e) => setPriceRupees(e.target.value)}
            placeholder="2400"
            className={INPUT_CLASS}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={`quote-deposit-${enquiry.id}`} className="block text-[11px] font-semibold text-ink">
            Deposit (₹, optional)
          </label>
          <input
            id={`quote-deposit-${enquiry.id}`}
            type="number"
            min={0}
            step="1"
            value={depositRupees}
            onChange={(e) => setDepositRupees(e.target.value)}
            placeholder="800"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor={`quote-note-${enquiry.id}`} className="block text-[11px] font-medium text-ink/80">
          Quote note (optional)
        </label>
        <input
          id={`quote-note-${enquiry.id}`}
          type="text"
          value={quoteNote}
          onChange={(e) => setQuoteNote(e.target.value)}
          placeholder="Includes custom topper & delivery"
          className={INPUT_CLASS}
        />
      </div>

      {error && <p className="text-[11px] font-medium text-accent">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-success px-4 py-2 text-xs font-semibold text-cream disabled:opacity-60"
      >
        <MessageCircle className="h-3.5 w-3.5" />
        {saving ? 'Saving quote…' : enquiry.status === 'quoted' ? 'Update & Send quote' : 'Send quote'}
      </button>
    </form>
  );
}
