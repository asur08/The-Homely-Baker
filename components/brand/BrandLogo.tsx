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
