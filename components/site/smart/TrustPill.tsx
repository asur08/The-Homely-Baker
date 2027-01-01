import { ShieldCheck } from 'lucide-react';
import { badgeHeadline, fssaiKind, type FssaiBadgeInfo } from '@/lib/fssai';

/**
 * The FSSAI check, near the top of the page where people decide to trust a home kitchen. Same
 * wording as the footer badge: it says what was checked, never "food safety verified".
 */
export function TrustPill({ badge }: { badge: FssaiBadgeInfo }) {
  return (
    <p data-testid="trust-pill" className="sm-trust">
      <ShieldCheck aria-hidden className="size-4 shrink-0" />
      <span>
        <span className="font-semibold">{badgeHeadline(badge)}</span>
        <span className="text-ink/70">
          {' '}
          · {fssaiKind(badge.fssaiNumber)} {badge.fssaiNumber}
        </span>
      </span>
    </p>
  );
}
