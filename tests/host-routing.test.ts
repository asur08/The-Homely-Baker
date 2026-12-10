import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { resolveHostRoute } from '@/lib/host-routing';
import { middleware } from '@/middleware';

const ROOT = 'bakeshelf.example';
const route = (host: string, pathname: string, search = '', rootDomain: string | null = ROOT) =>
  resolveHostRoute({ host, pathname, search, rootDomain, protocol: 'https:' });

describe('resolveHostRoute', () => {
  it('passes everything when no root domain is set', () => {
    expect(route('amma.bakeshelf.example', '/menu', '', null)).toEqual({ kind: 'pass' });
  });

  it('rewrites a shop subdomain under /s/<slug>, ignoring case and port', () => {
    expect(route('Amma.Bakeshelf.Example:3000', '/')).toEqual({ kind: 'rewrite', pathname: '/s/amma' });
    expect(route('amma.bakeshelf.example', '/menu')).toEqual({ kind: 'rewrite', pathname: '/s/amma/menu' });
    expect(route('amma.bakeshelf.example', '/order/AM-1234')).toEqual({ kind: 'rewrite', pathname: '/s/amma/order/AM-1234' });
  });

  it('passes API, Next files, static files and paths already under the slug', () => {
    for (const p of ['/api/shops/amma/orders', '/_next/static/x.js', '/icons/kitchen-192.png', '/favicon.ico', '/s/amma/menu']) {
      expect(route('amma.bakeshelf.example', p)).toEqual({ kind: 'pass' });
    }
  });

  it('sends kitchen and login pages from a subdomain back to the main site', () => {
    expect(route('amma.bakeshelf.example', '/kitchen', '?welcome=1')).toEqual({
      kind: 'redirect',
      url: 'https://bakeshelf.example/s/amma/kitchen?welcome=1',
    });
    expect(route('amma.bakeshelf.example', '/login')).toEqual({ kind: 'redirect', url: 'https://bakeshelf.example/login' });
  });

  it('redirects root customer pages to the personal link, but not the kitchen', () => {
    expect(route('bakeshelf.example', '/s/amma/menu', '?x=1')).toEqual({
      kind: 'redirect',
      url: 'https://amma.bakeshelf.example/menu?x=1',
    });
    expect(route('www.bakeshelf.example', '/s/amma')).toEqual({ kind: 'redirect', url: 'https://amma.bakeshelf.example/' });
    expect(route('bakeshelf.example', '/s/amma/kitchen')).toEqual({ kind: 'pass' });
    expect(route('bakeshelf.example', '/')).toEqual({ kind: 'pass' });
    expect(route('bakeshelf.example', '/login')).toEqual({ kind: 'pass' });
  });

  it('leaves www, deeper subdomains, reserved names and other hosts alone', () => {
    expect(route('www.bakeshelf.example', '/')).toEqual({ kind: 'pass' });
    expect(route('a.b.bakeshelf.example', '/menu')).toEqual({ kind: 'pass' });
    expect(route('api.bakeshelf.example', '/menu')).toEqual({ kind: 'pass' });
    expect(route('preview-123.vercel.app', '/s/amma/menu')).toEqual({ kind: 'pass' });
  });
});

describe('middleware with a root domain', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('rewrites and redirects', async () => {
    vi.stubEnv('NEXT_PUBLIC_ROOT_DOMAIN', ROOT);
    const rewritten = await middleware(new NextRequest('https://amma.bakeshelf.example/menu'));
    expect(rewritten.headers.get('x-middleware-rewrite')).toBe('https://amma.bakeshelf.example/s/amma/menu');
    const redirected = await middleware(new NextRequest('https://bakeshelf.example/s/amma/menu'));
    expect(redirected.status).toBe(307);
    expect(redirected.headers.get('location')).toBe('https://amma.bakeshelf.example/menu');
  });
});
