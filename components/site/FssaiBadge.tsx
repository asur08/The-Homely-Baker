import { ShieldCheck } from 'lucide-react';
import { fssaiKind, formatDayMonthYear, formatMonthYear, type FssaiBadgeInfo } from '@/lib/fssai';

/**
 * "FSSAI number checked": shown when the platform team has matched the shop's number against
 * FSSAI's own record. It says only what was checked (number, name, dates), never "food safety
 * verified", and carries no FSSAI logo.
 */
export function FssaiBadge({ badge }: { badge: FssaiBadgeInfo }) {
  return (
    <div data-testid="fssai-badge" className="inline-flex max-w-sm items-start gap-2 rounded-2xl bg-cream/10 px-3 py-2 text-xs text-cream/85">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="font-semibold text-cream">
          FSSAI number checked · Valid till {formatMonthYear(badge.validTill)}
        </p>
        <p>
          {fssaiKind(badge.fssaiNumber)} {badge.fssaiNumber} · {badge.nameOnRecord}
        </p>
        <p className="text-cream/70">Checked {formatDayMonthYear(badge.checkedAt)} against FSSAI&apos;s public record</p>
      </div>
    </div>
  );
}
