import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Architectural Bento Grid adapted from Aceternity BentoGrid and re-skinned
 * to 1px editorial hairlines and tonal surfaces (zero dark-tech glows).
 */
export function BentoGrid({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn('grid grid-cols-1 gap-px border border-sign/15 bg-sign/15 md:grid-cols-3', className)}>
      {children}
    </div>
  );
}

export function BentoGridItem({
  className,
  indexLabel,
  title,
  description,
  header,
  footerLabel,
  icon,
}: {
  className?: string;
  indexLabel?: string;
  title: ReactNode;
  description: ReactNode;
  header?: ReactNode;
  footerLabel?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <article
      className={cn(
        'group/bento flex flex-col justify-between gap-6 bg-ivory p-6 transition-colors duration-200 hover:bg-white sm:p-7',
        className,
      )}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          {indexLabel && (
            <span className="font-mono text-xs tracking-[0.14em] text-steel uppercase tabular-nums">
              {indexLabel}
            </span>
          )}
          {icon && <span className="text-sienna">{icon}</span>}
        </div>
        <div className="space-y-2">
          <h3 className="font-heading text-2xl leading-[1.15] font-semibold tracking-[-0.015em] text-sign">
            {title}
          </h3>
          <p className="text-[15px] leading-[1.6] text-steel">{description}</p>
        </div>
        {header && <div className="pt-1">{header}</div>}
      </div>

      {footerLabel && (
        <div className="border-t border-sign/10 pt-3 font-mono text-[11px] tracking-[0.12em] text-steel uppercase">
          {footerLabel}
        </div>
      )}
    </article>
  );
}
