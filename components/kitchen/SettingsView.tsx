'use client';

import { useState } from 'react';
import { applyRules, rulesFromShop } from '@/components/kitchen/settings-draft';
import { RulesFields, type RulesDraft } from '@/components/signup/RulesFields';
import { fieldClass, labelClass } from '@/components/signup/SimpleProductFields';
import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import type { ShopConfig, ShopCopy } from '@/lib/types';

interface SettingsViewProps {
  shop: ShopConfig;
  copy: ShopCopy | null;
  admin: ShopAdminRepository;
  chime: boolean;
}

/** Shop rules, pause message, cancellation policy and the new-order sound. */
export function SettingsView({ shop, copy, admin, chime: initialChime }: SettingsViewProps) {
  const [current, setCurrent] = useState(shop);
  const [rules, setRules] = useState<RulesDraft>(() => rulesFromShop(shop));
  const [minDelivery, setMinDelivery] = useState(shop.minDeliveryOrderPaise ? String(shop.minDeliveryOrderPaise / 100) : '');
  const [pausedBanner, setPausedBanner] = useState(copy?.pausedBanner ?? '');
  const [chime, setChime] = useState(initialChime);
  const [message, setMessage] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const locked = !admin.editable;

  async function save() {
    const result = applyRules(current, rules, minDelivery);
    if ('error' in result) return setMessage({ kind: 'error', text: result.error });
    if (copy && !pausedBanner.trim()) return setMessage({ kind: 'error', text: 'Write a pause message for customers.' });
    setSaving(true);
    setMessage(null);
    try {
      setCurrent(await admin.updateShopConfig(shop.slug, result.config));
      if (copy && pausedBanner.trim() !== copy.pausedBanner) {
        await admin.updateShopCopy(shop.slug, { ...copy, pausedBanner: pausedBanner.trim() });
      }
      setMessage({ kind: 'ok', text: 'Saved.' });
    } catch (e) {
      setMessage({ kind: 'error', text: e instanceof Error ? e.message : 'Could not save. Try again.' });
    }
    setSaving(false);
  }

  async function toggleChime() {
    try {
      await admin.setChime(shop.slug, !chime);
      setChime(!chime);
    } catch (e) {
      setMessage({ kind: 'error', text: e instanceof Error ? e.message : 'Could not change the sound.' });
    }
  }

  return (
    <section className="space-y-5">
      <h2 className="font-display text-xl font-semibold">Settings</h2>
      {locked && <p className="rounded-xl bg-butter/60 px-3 py-2 text-sm">Editing needs live mode.</p>}
      <RulesFields value={rules} onChange={(patch) => setRules((r) => ({ ...r, ...patch }))} disabled={locked} />
      <fieldset disabled={locked} className="space-y-4">
        <div>
          <label htmlFor="st-min" className={labelClass}>Smallest order for delivery in ₹ (empty for none)</label>
          <input id="st-min" className={fieldClass} inputMode="numeric" value={minDelivery} onChange={(e) => setMinDelivery(e.target.value)} />
        </div>
        {copy && (
          <div>
            <label htmlFor="st-paused" className={labelClass}>Message shown when you pause orders</label>
            <textarea id="st-paused" className={fieldClass} rows={2} maxLength={200} value={pausedBanner} onChange={(e) => setPausedBanner(e.target.value)} />
          </div>
        )}
        <button
          type="button"
          role="switch"
          aria-checked={chime}
          aria-label="Sound for new orders"
          onClick={() => void toggleChime()}
          className="rounded-full border border-ink/20 px-3 py-1.5 text-sm font-semibold"
        >
          Sound for new orders: {chime ? 'On' : 'Off'}
        </button>
      </fieldset>
      {message && (
        <p role={message.kind === 'error' ? 'alert' : 'status'} className={`text-sm font-medium ${message.kind === 'error' ? 'text-accent' : 'text-success'}`}>
          {message.text}
        </p>
      )}
      <button type="button" onClick={save} disabled={locked || saving} className="rounded-full bg-ink px-5 py-2.5 font-semibold text-cream disabled:opacity-50">
        Save
      </button>
    </section>
  );
}
