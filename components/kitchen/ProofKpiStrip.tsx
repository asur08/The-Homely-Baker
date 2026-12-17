'use client';

import { useMemo, type ReactNode } from 'react';
import { ClipboardCheck, HandCoins, MessageSquareHeart, NotebookPen } from 'lucide-react';
import { formatInr } from '@/lib/format';
import { computeProofMetrics } from '@/lib/proof';
import type { Enquiry, Order } from '@/lib/types';
import { NumberTicker } from '@/components/ui/NumberTicker';

interface ProofKpiStripProps {
  orders: Order[];
  enquiries: Enquiry[];
}

interface TileProps {
  label: string;
  icon: ReactNode;
  /** Frosting tint behind the tile and a matching dark ink for its icon. */
  tint: string;
  iconInk: string;
  value: ReactNode;
  valueTestId: string;
  hint: ReactNode;
  valueClass?: string;
}

function Tile({ label, icon, tint, iconInk, value, valueTestId, hint, valueClass = 'text-ink' }: TileProps) {
  return (
    <div className={`k-lift relative overflow-hidden rounded-[24px] p-4 shadow-[0_14px_28px_-22px_rgba(59,34,24,0.55)] sm:p-5 ${tint}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.95rem] font-extrabold text-ink/85">{label}</p>
        <span className={`grid h-9 w-9 flex-none place-items-center rounded-full bg-white/80 ${iconInk}`} aria-hidden="true">
          {icon}
        </span>
      </div>
      <p data-testid={valueTestId} className={`mt-2 font-display text-[1.85rem] leading-none tabular-nums sm:text-[2.2rem] ${valueClass}`}>
        {value}
      </p>
      <p className="mt-2 text-sm text-ink/75 tabular-nums">{hint}</p>
    </div>
  );
}

/**
 * The four numbers a baker watches, on frosting-coloured tiles (blush, butter, mint, peach).
 * Numbers count up to their new value when an order moves (NumberTicker).
 */
export function ProofKpiStrip({ orders, enquiries }: ProofKpiStripProps) {
  const metrics = useMemo(() => computeProofMetrics(orders, enquiries), [orders, enquiries]);

  return (
    <section
      data-testid="proof-kpi-strip"
      aria-label="Kitchen proof metrics"
      className="k-stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
    >
      <Tile
        label="Confirmed Orders"
        tint="bg-[#FDE7EC]"
        iconInk="text-[#8A2238]"
        icon={<ClipboardCheck className="h-[18px] w-[18px]" />}
        valueTestId="kpi-confirmed-count"
        value={<NumberTicker value={metrics.confirmedCount} />}
        hint={`${metrics.pendingNewCount} awaiting WhatsApp`}
      />
      <Tile
        label="Confirmed ₹"
        tint="bg-[#FFF1C9]"
        iconInk="text-[#7A5200]"
        icon={<NotebookPen className="h-[18px] w-[18px]" />}
        valueTestId="kpi-confirmed-paise"
        value={<NumberTicker value={metrics.bookedPaise} format={(v) => formatInr(Math.round(v))} />}
        hint="Booked value"
      />
      <Tile
        label="Paid ₹"
        tint="bg-[#DFF0E7]"
        iconInk="text-[#1F5A3E]"
        icon={<HandCoins className="h-[18px] w-[18px]" />}
        valueTestId="kpi-paid-paise"
        valueClass="text-[#1F5A3E]"
        value={<NumberTicker value={metrics.collectedPaise} format={(v) => formatInr(Math.round(v))} />}
        hint="Collected"
      />
      <Tile
        label="Enquiry Conv."
        tint="bg-[#FCE3D6]"
        iconInk="text-[#7A2E1D]"
        icon={<MessageSquareHeart className="h-[18px] w-[18px]" />}
        valueTestId="kpi-conversion-pct"
        value={<NumberTicker value={metrics.conversionPct} format={(v) => `${Math.round(v)}%`} />}
        hint={`${metrics.wonEnquiryCount}/${metrics.enquiryCount} won`}
      />
    </section>
  );
}
