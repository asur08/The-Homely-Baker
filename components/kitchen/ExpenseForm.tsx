'use client';

import { useState } from 'react';
import { rupeesToPaise } from '@/lib/money-input';
import type { ExpenseInput } from '@/lib/repo';

interface ExpenseFormProps {
  /** Default date for a new expense (YYYY-MM-DD). */
  defaultDay: string;
  onAdd: (input: ExpenseInput) => Promise<boolean>;
}

const field =
  'rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3 py-2 text-sm text-ink placeholder:text-ink/55 focus:border-ink focus:outline-none';

/** Add one expense: date, what it was for, and how much in rupees. */
export function ExpenseForm({ defaultDay, onAdd }: ExpenseFormProps) {
  const [day, setDay] = useState(defaultDay);
  const [item, setItem] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!item.trim()) return setError('What was it for?');
    const money = rupeesToPaise(amount);
    if ('error' in money) return setError(money.error.replace('price', 'amount'));
    setError(null);
    setSaving(true);
    const ok = await onAdd({ day, item: item.trim(), amountPaise: money.paise });
    setSaving(false);
    if (ok) {
      setItem('');
      setAmount('');
    }
  };

  return (
    <form onSubmit={submit} noValidate aria-label="Add an expense" className="space-y-2">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[9rem_1fr_7rem_auto]">
        <label className="sr-only" htmlFor="expense-day">Date</label>
        <input id="expense-day" type="date" required value={day} onChange={(e) => setDay(e.target.value)} className={field} />
        <label className="sr-only" htmlFor="expense-item">What for</label>
        <input
          id="expense-item"
          type="text"
          maxLength={80}
          value={item}
          onChange={(e) => setItem(e.target.value)}
          placeholder="Flour, butter, gas, boxes…"
          className={field}
        />
        <label className="sr-only" htmlFor="expense-amount">Amount in rupees</label>
        <input
          id="expense-amount"
          type="text"
          inputMode="numeric"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="₹ amount"
          className={field}
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-ink px-4 py-2 text-xs font-bold text-cream hover:opacity-90 disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Add expense'}
        </button>
      </div>
      {error && <p role="alert" className="text-xs font-medium text-accent">{error}</p>}
    </form>
  );
}
