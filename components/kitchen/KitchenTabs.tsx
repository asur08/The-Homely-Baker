'use client';

import type { LayoutGrid } from 'lucide-react';

export type KitchenTab =
  | 'board'
  | 'enquiries'
  | 'prep'
  | 'customers'
  | 'money'
  | 'insights'
  | 'offers'
  | 'feedback'
  | 'menu'
  | 'share'
  | 'settings';

export interface KitchenTabItem {
  id: KitchenTab;
  label: string;
  Icon: typeof LayoutGrid;
  count?: number;
}

/** Eleven views in three groups so the baker sees three choices, not eleven (design audit F4). */
export const KITCHEN_GROUPS = [
  { id: 'today', label: 'Today', tabs: ['board', 'prep', 'enquiries'] },
  { id: 'business', label: 'Business', tabs: ['money', 'insights', 'customers', 'feedback'] },
  { id: 'shop', label: 'Shop', tabs: ['menu', 'offers', 'share', 'settings'] },
] as const satisfies readonly { id: string; label: string; tabs: readonly KitchenTab[] }[];

export type KitchenGroupId = (typeof KITCHEN_GROUPS)[number]['id'];

export function groupOfTab(tab: KitchenTab): KitchenGroupId {
  return KITCHEN_GROUPS.find((g) => (g.tabs as readonly KitchenTab[]).includes(tab))?.id ?? 'today';
}

interface TabsProps {
  tabs: KitchenTabItem[];
  tab: KitchenTab;
  onSelect: (tab: KitchenTab) => void;
}

function itemsOf(tabs: KitchenTabItem[], ids: readonly KitchenTab[]): KitchenTabItem[] {
  return ids.flatMap((id) => tabs.filter((t) => t.id === id));
}

/** Mobile & tablet segmented group switcher and crisp sub-view chips (instant state switch). */
export function KitchenGroupTabs({ tabs, tab, onSelect }: TabsProps) {
  const groupId = groupOfTab(tab);
  const group = KITCHEN_GROUPS.find((g) => g.id === groupId)!;

  return (
    <div className="space-y-2.5">
      <div
        role="tablist"
        aria-label="Kitchen sections"
        className="grid grid-cols-3 gap-1 rounded-[var(--radius-tile)] border border-ink/15 bg-butter/55 p-1"
      >
        {KITCHEN_GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={g.id === groupId}
            onClick={() => onSelect(g.tabs[0])}
            className={`min-h-11 rounded-[calc(var(--radius-tile)-2px)] px-3 text-sm font-semibold transition-colors ${
              g.id === groupId ? 'bg-ink text-cream' : 'text-ink/80 hover:bg-butter'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label={`${group.label} views`} role="group">
        {itemsOf(tabs, group.tabs).map(({ id, label, count }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => onSelect(id)}
            className={`min-h-11 rounded-[var(--radius-button)] border px-3.5 text-sm font-semibold transition-colors ${
              tab === id
                ? 'border-ink bg-ink text-cream'
                : 'border-ink/15 bg-cream text-ink/85 hover:bg-butter/70'
            }`}
          >
            {count !== undefined ? `${label} (${count})` : label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Desktop sidebar navigation rail grouped into Today / Business / Shop. */
export function KitchenSidebarTabs({ tabs, tab, onSelect }: TabsProps) {
  return (
    <nav aria-label="Kitchen views" className="space-y-5">
      {KITCHEN_GROUPS.map((g) => (
        <div key={g.id} role="menu" aria-label={g.label} className="space-y-1">
          <p aria-hidden="true" className="px-3 text-xs font-bold tracking-wider text-cream/60 uppercase">
            {g.label}
          </p>
          {itemsOf(tabs, g.tabs).map(({ id, label, Icon, count }) => (
            <button
              key={id}
              type="button"
              role="menuitem"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => onSelect(id)}
              className={`flex min-h-10 w-full items-center justify-between rounded-[var(--radius-tile)] px-3 text-sm font-medium transition-colors ${
                tab === id
                  ? 'bg-primary font-semibold text-ink'
                  : 'text-cream/85 hover:bg-cream/10 hover:text-cream'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </span>
              {count !== undefined && (
                <span className="font-mono text-sm tabular-nums opacity-80">{count}</span>
              )}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}
