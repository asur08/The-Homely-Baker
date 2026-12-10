// Browser safety headers, used by next.config.ts. Kept here so tests can check them.

export interface HeaderRule {
  source: string;
  headers: { key: string; value: string }[];
}

/** Sent with every page and API answer. */
export const BASE_SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Other sites may not show our pages inside a frame (stops click-jacking tricks).
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
];

/** Order pages carry the secret link in their address, so they never tell other sites where the visitor came from. */
const NO_REFERRER = [{ key: 'Referrer-Policy', value: 'no-referrer' }];

/** Header rules for next.config.ts. Later rules win, so the order-page rules come last. */
export function securityHeaderRules(): HeaderRule[] {
  return [
    { source: '/:path*', headers: BASE_SECURITY_HEADERS },
    { source: '/s/:slug/order/:path*', headers: NO_REFERRER },
    // Personal links (<slug>.<root>/order/<code>) before the middleware rewrite.
    { source: '/order/:path*', headers: NO_REFERRER },
  ];
}
