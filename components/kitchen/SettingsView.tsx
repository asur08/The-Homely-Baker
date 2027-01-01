'use client';

import { useState, type FormEvent } from 'react';
import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import { DEMO_EDIT_MESSAGE } from '@/lib/repo/demo-admin';
import type { ShopConfig, ShopCopy } from '@/lib/types';
import { PolicyPicker } from '@/components/signup/PolicyPicker';
import { SlotsEditor } from '@/components/kitchen/SettingsLists';
import { DeliveryAreaEditor } from '@/components/delivery/DeliveryAreaEditor';
import { formFromShop, shopFromForm, type SettingsForm } from '@/components/kitchen/settings-form';
import { pushToast } from '@/components/ui/ToastStack';
import { MotionPicker } from '@/components/kitchen/MotionPicker';
import { ThemePicker } from '@/components/themes/ThemePicker';

interface SettingsViewProps {
  shop: ShopConfig;
  copy: ShopCopy;
  chime: boolean;
  repo: ShopAdminRepository;
  onSaved?: (shop: ShopConfig, meta?: { copy?: ShopCopy; chime?: boolean }) => void;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const field = 'w-full rounded-xl border border-ink/20 bg-white px-3 py-2.5 text-base disabled:opacity-60';
const label = 'block space-y-1 text-sm font-medium';

/** The kitchen Settings tab: rules, times, delivery, pause message, cancellation policy, design and chime. */
export function SettingsView({ shop, copy, chime, repo, onSaved }: SettingsViewProps) {
  const [form, setForm] = useState<SettingsForm>(() => formFromShop(shop, copy.pausedBanner, chime));
  // An older shop with named delivery areas and no spot on the map yet.
  const needsSpot = shop.deliveryZones.length > 0 && !shop.location;
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const readOnly = !repo.editable;
  const set = (patch: Partial<SettingsForm>) => setForm((f) => ({ ...f, ...patch }));

  async function save(e: FormEvent) {
    e.preventDefault();
    const r = shopFromForm(shop, form);
    if ('error' in r) return setError(r.error);
    setError(null);
    setSaving(true);
    try {
      const saved = await repo.updateShopConfig(shop.slug, r.config);
      let nextCopy: ShopCopy | undefined;
      if (form.pausedBanner.trim() !== copy.pausedBanner) {
        nextCopy = { ...copy, pausedBanner: form.pausedBanner.trim() };
        await repo.updateShopCopy(shop.slug, nextCopy);
      }
      if (form.chime !== chime) await repo.setChime(shop.slug, form.chime);
      pushToast('Settings saved', 'success');
      onSaved?.(saved, { copy: nextCopy, chime: form.chime });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      {readOnly && <p className="rounded-xl bg-butter/60 p-3 text-sm">{DEMO_EDIT_MESSAGE}</p>}
      <h2 className="font-heading text-lg font-semibold">Shop settings</h2>
      <fieldset disabled={readOnly} className="space-y-5">
        <label className={label}>
          <span>Notice needed (days)</span>
          <input type="number" className={field} value={form.customLeadDays} onChange={(e) => set({ customLeadDays: Number(e.target.value) })} />
        </label>
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className={label}>
              <span>Opens at</span>
              <input type="time" className={field} value={form.openTime} onChange={(e) => set({ openTime: e.target.value })} />
            </label>
            <label className={label}>
              <span>Closes at</span>
              <input type="time" className={field} value={form.closeTime} onChange={(e) => set({ closeTime: e.target.value })} />
            </label>
            <label className={label}>
              <span>Same-day order cut-off</span>
              <input type="time" className={field} value={form.sameDayCutoff} onChange={(e) => set({ sameDayCutoff: e.target.value })} />
            </label>
          </div>
          <p className="text-sm text-ink/70">
            Pickups and deliveries run until closing time. Orders placed after the cut-off schedule for tomorrow or later.
          </p>
        </div>
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium">Closed on</legend>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((day, i) => (
              <label
                key={day}
                className="inline-flex min-h-11 min-w-16 cursor-pointer items-center gap-2 rounded-full border border-ink/15 px-3 text-sm has-[:checked]:border-ink has-[:checked]:bg-butter"
              >
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-current"
                  checked={form.closedDays.includes(i)}
                  onChange={() => set({ closedDays: form.closedDays.includes(i) ? form.closedDays.filter((d) => d !== i) : [...form.closedDays, i] })}
                />
                {day}
              </label>
            ))}
          </div>
        </fieldset>
        <SlotsEditor rows={form.slots} disabled={readOnly} onChange={(slots) => set({ slots })} />
        {needsSpot && (
          <p className="rounded-lg bg-butter/60 px-3 py-2 text-sm">
            Mark your kitchen on the map and set your delivery distances, so customers far away can&apos;t pick
            delivery. Until then, you confirm the fee on each delivery order.
          </p>
        )}
        <DeliveryAreaEditor
          draft={form.delivery}
          disabled={readOnly}
          onChange={(patch) => set({ delivery: { ...form.delivery, ...patch } })}
        />
        <label className={label}>
          <span>Minimum order for delivery (₹)</span>
          <input inputMode="numeric" className={field} value={form.minDeliveryText} onChange={(e) => set({ minDeliveryText: e.target.value })} />
        </label>
        <label className={label}>
          <span>Message when you pause orders</span>
          <textarea className={field} maxLength={300} value={form.pausedBanner} onChange={(e) => set({ pausedBanner: e.target.value })} />
        </label>
        <PolicyPicker
          choice={form.policyChoice}
          custom={form.customPolicy}
          onChange={(policyChoice, customPolicy) => set({ policyChoice, customPolicy })}
        />
        <section className="space-y-2" aria-labelledby="settings-design">
          <h3 id="settings-design" className="text-sm font-medium">
            Shop design
          </h3>
          <p className="text-sm text-ink/70">Changes the colours, typefaces and shapes of your shop page.</p>
          <ThemePicker name="settings-theme" value={form.themePreset} onChange={(themePreset) => set({ themePreset })} />
        </section>
        <MotionPicker value={form.motion} onChange={(motion) => set({ motion })} />
        <label className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl border border-ink/15 px-3 text-sm font-medium">
          <input type="checkbox" className="h-5 w-5 accent-current" checked={form.offerBox} onChange={(e) => set({ offerBox: e.target.checked })} />
          Offer Build-Your-Own Box
        </label>
        <label className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl border border-ink/15 px-3 text-sm font-medium">
          <input
            type="checkbox"
            className="h-5 w-5 accent-current"
            checked={form.listedInDirectory}
            onChange={(e) => set({ listedInDirectory: e.target.checked })}
          />
          Show my shop on the Kochi Explore page
        </label>
        <label className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl border border-ink/15 px-3 text-sm font-medium">
          <input type="checkbox" className="h-5 w-5 accent-current" checked={form.chime} onChange={(e) => set({ chime: e.target.checked })} />
          Play a sound for new orders
        </label>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm font-medium text-accent">
          {error}
        </p>
      )}
      <button type="submit" disabled={readOnly || saving} className="rounded-full bg-ink px-6 py-3 font-semibold text-cream disabled:opacity-40">
        Save settings
      </button>
    </form>
  );
}
