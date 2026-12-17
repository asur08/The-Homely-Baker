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

/** Phone & tablet: three groups on a sliding honey pill, then round chips for the views inside. */
export function KitchenGroupTabs({ tabs, tab, onSelect }: TabsProps) {
  const groupId = groupOfTab(tab);
  const group = KITCHEN_GROUPS.find((g) => g.id === groupId)!;
  const index = KITCHEN_GROUPS.findIndex((g) => g.id === groupId);

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="Kitchen sections"
        className="relative grid grid-cols-3 rounded-full bg-white p-1.5 shadow-[0_10px_24px_-18px_rgba(59,34,24,0.6)]"
      >
        <span
          aria-hidden="true"
          className="absolute top-1.5 bottom-1.5 left-1.5 w-[calc((100%-0.75rem)/3)] rounded-full bg-ink shadow-[0_3px_0_#1F110B] transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(${index * 100}%)` }}
        />
        {KITCHEN_GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={g.id === groupId}
            onClick={() => onSelect(g.tabs[0])}
            className={`relative min-h-11 rounded-full px-3 text-[0.95rem] font-extrabold transition-colors duration-300 ${
              g.id === groupId ? 'text-cream' : 'text-ink/75 hover:text-ink'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" aria-label={`${group.label} views`} role="group">
        {itemsOf(tabs, group.tabs).map(({ id, label, Icon, count }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => onSelect(id)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[0.95rem] font-bold transition-[background-color,color,translate] duration-300 ${
              tab === id
                ? 'bg-primary text-ink shadow-[0_3px_0_#C99A2E]'
                : 'bg-white/70 text-ink/80 hover:bg-white'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {count !== undefined ? `${label} (${count})` : label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Desktop: the chocolate sidebar's menu, in three groups with handwritten headings. */
export function KitchenSidebarTabs({ tabs, tab, onSelect }: TabsProps) {
  return (
    <nav aria-label="Kitchen views" className="space-y-4">
      {KITCHEN_GROUPS.map((g) => (
        <div key={g.id} role="menu" aria-label={g.label} className="space-y-1">
          <p aria-hidden="true" className="px-3 font-hand text-[1.35rem] leading-none font-semibold text-[#F6D58E]">
            {g.label}
          </p>
          {itemsOf(tabs, g.tabs).map(({ id, label, Icon, count }) => (
            <button
              key={id}
              type="button"
              role="menuitem"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => onSelect(id)}
              className={`group flex min-h-10 w-full items-center justify-between rounded-full px-3.5 text-[0.95rem] transition-[background-color,color,translate] duration-300 ${
                tab === id
                  ? 'bg-primary font-extrabold text-ink shadow-[0_3px_0_#C99A2E]'
                  : 'font-semibold text-[#FFF3D6]/85 hover:translate-x-1 hover:bg-white/10 hover:text-[#FFF3D6]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:-rotate-12" aria-hidden="true" />
                <span>{label}</span>
              </span>
              {count !== undefined && (
                <span
                  className={`min-w-6 rounded-full px-1.5 text-center text-sm font-bold tabular-nums ${
                    tab === id ? 'bg-ink/10' : 'bg-white/10'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}
