interface LegalLinksProps {
  /** Text before the links, e.g. "By placing this order you agree to our". */
  lead?: string;
  className?: string;
}

/**
 * Links to the Terms and Privacy pages. Plain <a> tags with absolute paths, so they reach the
 * main site from personal shop links too (the middleware sends /terms and /privacy there).
 */
export function LegalLinks({ lead, className = '' }: LegalLinksProps) {
  return (
    <p className={`flex flex-wrap items-center gap-x-1.5 ${className}`}>
      {lead ? <span>{lead}</span> : null}
      <a href="/terms" target="_blank" rel="noopener" className="inline-flex min-h-11 items-center font-semibold underline">
        Terms
      </a>
      <span>and</span>
      <a href="/privacy" target="_blank" rel="noopener" className="inline-flex min-h-11 items-center font-semibold underline">
        Privacy Policy
      </a>
      <span>.</span>
    </p>
  );
}
