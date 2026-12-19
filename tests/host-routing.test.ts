import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { resolveHostRoute } from '@/lib/host-routing';
import { middleware } from '@/middleware';

const ROOT = 'thehomelybaker.com';
const route = (host: string, pathname: string, search = '', rootDomain: string | null = ROOT) =>
  resolveHostRoute({ host, pathname, search, rootDomain, protocol: 'https:' });

describe('resolveHostRoute', () => {
  it('passes everything when no root domain is set', () => {
    expect(route('amma.thehomelybaker.com', '/menu', '', null)).toEqual({ kind: 'pass' });
  });

  it('rewrites a shop subdomain under /s/<slug>, ignoring case and port', () => {
    expect(route('Amma.TheHomelyBaker.Com:3000', '/')).toEqual({ kind: 'rewrite', pathname: '/s/amma' });
    expect(route('amma.thehomelybaker.com', '/menu')).toEqual({ kind: 'rewrite', pathname: '/s/amma/menu' });
    expect(route('amma.thehomelybaker.com', '/order/AM-1234')).toEqual({ kind: 'rewrite', pathname: '/s/amma/order/AM-1234' });
  });

  it('passes API, Next files, static files and paths already under the slug', () => {
    for (const p of ['/api/shops/amma/orders', '/_next/static/x.js', '/icons/kitchen-192.png', '/favicon.ico', '/s/amma/menu']) {
      expect(route('amma.thehomelybaker.com', p)).toEqual({ kind: 'pass' });
    }
  });

  it('sends kitchen and login pages from a subdomain back to the main site', () => {
    expect(route('amma.thehomelybaker.com', '/kitchen', '?welcome=1')).toEqual({
      kind: 'redirect',
      url: 'https://thehomelybaker.com/s/amma/kitchen?welcome=1',
    });
    expect(route('amma.thehomelybaker.com', '/login')).toEqual({ kind: 'redirect', url: 'https://thehomelybaker.com/login' });
  });

  it('redirects root customer pages to the personal link, but not the kitchen', () => {
    expect(route('thehomelybaker.com', '/s/amma/menu', '?x=1')).toEqual({
      kind: 'redirect',
      url: 'https://amma.thehomelybaker.com/menu?x=1',
    });
    expect(route('www.thehomelybaker.com', '/s/amma')).toEqual({ kind: 'redirect', url: 'https://amma.thehomelybaker.com/' });
    expect(route('thehomelybaker.com', '/s/amma/kitchen')).toEqual({ kind: 'pass' });
    expect(route('thehomelybaker.com', '/')).toEqual({ kind: 'pass' });
    expect(route('thehomelybaker.com', '/login')).toEqual({ kind: 'pass' });
  });

  it('leaves www, deeper subdomains, reserved names and other hosts alone', () => {
    expect(route('www.thehomelybaker.com', '/')).toEqual({ kind: 'pass' });
    expect(route('a.b.thehomelybaker.com', '/menu')).toEqual({ kind: 'pass' });
    expect(route('api.thehomelybaker.com', '/menu')).toEqual({ kind: 'pass' });
    expect(route('preview-123.vercel.app', '/s/amma/menu')).toEqual({ kind: 'pass' });
  });
});

describe('middleware with a root domain', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('rewrites and redirects', async () => {
    vi.stubEnv('NEXT_PUBLIC_ROOT_DOMAIN', ROOT);
    const rewritten = await middleware(new NextRequest('https://amma.thehomelybaker.com/menu'));
    expect(rewritten.headers.get('x-middleware-rewrite')).toBe('https://amma.thehomelybaker.com/s/amma/menu');
    const redirected = await middleware(new NextRequest('https://thehomelybaker.com/s/amma/menu'));
    expect(redirected.status).toBe(307);
    expect(redirected.headers.get('location')).toBe('https://amma.thehomelybaker.com/menu');
  });
});
