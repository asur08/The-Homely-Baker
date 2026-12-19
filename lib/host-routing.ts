import { RESERVED_SLUGS } from '@/lib/slug';

export type HostRoute =
  | { kind: 'pass' }
  /** amma.<root>/menu → /s/amma/menu */
  | { kind: 'rewrite'; pathname: string }
  /** <root>/s/amma/menu → https://amma.<root>/menu */
  | { kind: 'redirect'; url: string };

export interface HostRouteInput {
  /** The Host header, e.g. "amma.thehomelybaker.com:3000". */
  host: string;
  pathname: string;
  /** "?a=1" or "". */
  search: string;
  /** NEXT_PUBLIC_ROOT_DOMAIN, e.g. "thehomelybaker.com"; null turns personal links off. */
  rootDomain: string | null;
  /** "https:" or "http:" (local testing). */
  protocol?: string;
}

/** Subdomains that belong to the platform, never to a shop (demo shops do get personal links). */
const PLATFORM_LABELS = new Set(RESERVED_SLUGS.filter((s) => !s.endsWith('-demo')));
const LABEL = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
/** Pages that live on the main site: discovery, login, sign-up, OAuth callback, and legal pages. */
const ACCOUNT_PATH = /^\/(?:login|logout|signup|explore|auth\/callback|terms|privacy|contact)(?:\/|$)/;
const KITCHEN_PATH = /^\/kitchen(?:\/|$)/;
const ALWAYS_PASS = /^\/(?:api|_next)(?:\/|$)/;
const STATIC_FILE = /\/[^/]+\.[a-z0-9]+$/i;
const SHOP_PATH = /^\/s\/([a-z0-9-]+)(\/.*)?$/;

/**
 * Decides how a request is served when shops have personal links (<slug>.<root>).
 * Customer pages live on the subdomain; logins and the kitchen stay on the main site.
 */
export function resolveHostRoute({ host, pathname, search, rootDomain, protocol = 'https:' }: HostRouteInput): HostRoute {
  if (!rootDomain) return { kind: 'pass' };
  const root = rootDomain.toLowerCase().replace(/:\d+$/, '');
  const [hostname, port] = host.toLowerCase().split(':');
  const origin = (name: string) => `${protocol}//${name}${port ? `:${port}` : ''}`;

  if (hostname === root || hostname === `www.${root}`) {
    const match = SHOP_PATH.exec(pathname);
    if (!match || PLATFORM_LABELS.has(match[1])) return { kind: 'pass' };
    const rest = match[2] ?? '/';
    if (KITCHEN_PATH.test(rest)) return { kind: 'pass' };
    return { kind: 'redirect', url: `${origin(`${match[1]}.${root}`)}${rest}${search}` };
  }

  if (!hostname.endsWith(`.${root}`)) return { kind: 'pass' };
  const slug = hostname.slice(0, -(root.length + 1));
  if (!LABEL.test(slug) || PLATFORM_LABELS.has(slug)) return { kind: 'pass' };

  if (ACCOUNT_PATH.test(pathname)) return { kind: 'redirect', url: `${origin(root)}${pathname}${search}` };
  if (KITCHEN_PATH.test(pathname)) return { kind: 'redirect', url: `${origin(root)}/s/${slug}${pathname}${search}` };
  if (ALWAYS_PASS.test(pathname) || STATIC_FILE.test(pathname)) return { kind: 'pass' };
  if (pathname === `/s/${slug}` || pathname.startsWith(`/s/${slug}/`)) return { kind: 'pass' };
  return { kind: 'rewrite', pathname: `/s/${slug}${pathname === '/' ? '' : pathname}` };
}
