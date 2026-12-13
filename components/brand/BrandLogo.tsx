import { BRAND_NAME } from '@/lib/brand';

/**
 * Bundt-cake & olive-leaf emblem from The Homely Baker Brand Kit (Canva DAHdliWr-TY).
 */
export function BrandBundtIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Fluted bundt ring in Raw Sienna (#BB7125) */}
      <circle cx="20" cy="21" r="14" fill="#BB7125" />
      <g stroke="#F7F2E6" strokeWidth="1.5" strokeLinecap="round" opacity="0.72">
        <line x1="20" y1="7" x2="20" y2="14" />
        <line x1="20" y1="28" x2="20" y2="35" />
        <line x1="6" y1="21" x2="13" y2="21" />
        <line x1="27" y1="21" x2="34" y2="21" />
        <line x1="10.1" y1="11.1" x2="15" y2="16" />
        <line x1="25" y1="26" x2="29.9" y2="30.9" />
        <line x1="29.9" y1="11.1" x2="25" y2="16" />
        <line x1="15" y1="26" x2="10.1" y2="30.9" />
      </g>
      {/* Center hole */}
      <circle cx="20" cy="21" r="4.8" fill="#F7F2E6" />
      {/* Olive Green (#58771E) leaf accent */}
      <path
        d="M23.5 11.5C23.5 7.5 27.5 5 31.5 5.5C31.5 9.5 28 12.2 23.5 11.5Z"
        fill="#58771E"
      />
      <path d="M24 11.2L29.5 7" stroke="#F7F2E6" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Primary horizontal lockup for header & footer, faithful to Brand Kit 01 Primary Mark.
 */
export function BrandPrimaryMark({
  inverted = false,
  className = '',
}: {
  inverted?: boolean;
  className?: string;
}) {
  const inkClass = inverted ? 'text-paper' : 'text-sign';
  const accentClass = inverted ? 'text-cinnamon' : 'text-[#BB7125]';

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandBundtIcon className="h-8 w-8 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className={`font-heading text-base font-semibold tracking-tight whitespace-nowrap sm:text-[1.125rem] ${inkClass}`}>
          {BRAND_NAME}
        </span>
        <span className={`mt-1 text-[11px] font-medium whitespace-nowrap ${accentClass}`}>
          Fresh from home ovens
        </span>
      </span>
    </span>
  );
}

/**
 * Circular stamp sub-mark from Brand Kit 02 Sub-Marks & Usage.
 */
export function BrandSealMark({ className = 'h-16 w-16' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`${BRAND_NAME} — Fresh from home ovens`}
      className={className}
    >
      <defs>
        <path id="thb-seal-top" d="M 20,60 A 40,40 0 1,1 100,60" />
        <path id="thb-seal-bottom" d="M 102,64 A 42,42 0 0,1 18,64" />
      </defs>
      <circle cx="60" cy="60" r="56" fill="#F7F2E6" stroke="#34454C" strokeWidth="1.5" strokeOpacity="0.2" />
      <text fill="#34454C" fontSize="10.5" fontWeight="700" letterSpacing="2.2" fontFamily="serif">
        <textPath href="#thb-seal-top" startOffset="50%" textAnchor="middle">
          THE HOMELY BAKER
        </textPath>
      </text>
      <text fill="#BB7125" fontSize="9" fontWeight="700" letterSpacing="1.8" fontFamily="sans-serif">
        <textPath href="#thb-seal-bottom" startOffset="50%" textAnchor="middle">
          BAKED TO ORDER
        </textPath>
      </text>
      <g transform="translate(40, 40)">
        <circle cx="20" cy="20" r="14" fill="#BB7125" />
        <circle cx="20" cy="20" r="4.8" fill="#F7F2E6" />
        <path d="M23.5 10.5C23.5 6.5 27.5 4 31.5 4.5C31.5 8.5 28 11.2 23.5 10.5Z" fill="#58771E" />
      </g>
    </svg>
  );
}
