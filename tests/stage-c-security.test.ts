import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BASE_SECURITY_HEADERS, securityHeaderRules } from '@/lib/security-headers';

const header = (key: string) => BASE_SECURITY_HEADERS.find((h) => h.key === key)?.value;

describe('security headers', () => {
  it('block framing, sniffing and leaking full addresses on every page', () => {
    expect(header('X-Frame-Options')).toBe('DENY');
    expect(header('Content-Security-Policy')).toContain("frame-ancestors 'none'");
    expect(header('X-Content-Type-Options')).toBe('nosniff');
    expect(header('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(header('Permissions-Policy')).toContain('camera=()');
  });

  it('send no referrer at all from order pages, on both address styles', () => {
    const rules = securityHeaderRules();
    for (const source of ['/s/:slug/order/:path*', '/order/:path*']) {
      const rule = rules.find((r) => r.source === source);
      expect(rule?.headers).toEqual([{ key: 'Referrer-Policy', value: 'no-referrer' }]);
    }
    // The order-page rules must come after the catch-all so they win.
    expect(rules[0].source).toBe('/:path*');
  });
});

describe('library upkeep', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {
    dependencies: Record<string, string>;
    overrides?: Record<string, string>;
  };

  it('drops the unused form packages and adds server-only', () => {
    expect(pkg.dependencies['react-hook-form']).toBeUndefined();
    expect(pkg.dependencies['@hookform/resolvers']).toBeUndefined();
    expect(pkg.dependencies['server-only']).toBeDefined();
  });

  it('uses zod 4 and a fixed PostCSS', () => {
    expect(pkg.dependencies.zod).toMatch(/^\^4\./);
    expect(pkg.overrides?.postcss).toMatch(/^\^8\.5\./);
  });

  it('keeps the service key file server-only', () => {
    expect(readFileSync('lib/server/supabase-admin.ts', 'utf8')).toMatch(/^import 'server-only';/);
  });

  it('page transition uses theme colours, not fixed browns', () => {
    expect(readFileSync('components/site/PageTransition.tsx', 'utf8')).not.toMatch(/#[0-9A-Fa-f]{6}/);
  });
});
