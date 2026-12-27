import { NextResponse } from 'next/server';
import { NotConfiguredError } from '@/lib/server/errors';
import type { HandlerResult } from '@/lib/server/handler-utils';
import { humanCheckFailed, passesHumanCheck } from '@/lib/server/human-check';
import { clientIp, isRateLimited, rateLimited, type RateRule } from '@/lib/server/rate-limit';
import { createAdminDeps } from '@/lib/server/supabase-admin';

type Deps = ReturnType<typeof createAdminDeps>;

/** Largest JSON body we read. Photos travel as links now, so real requests are a few KB. */
export const MAX_JSON_BODY_BYTES = 64 * 1024;

const tooLarge = () =>
  NextResponse.json({ code: 'too_large', message: 'That request is too big. Please try again.' }, { status: 413 });

/** Reads the body as text, refusing anything over MAX_JSON_BODY_BYTES (null = too large). */
export async function readCappedText(request: Request): Promise<string | null> {
  const declared = Number(request.headers.get('content-length') ?? '');
  if (Number.isFinite(declared) && declared > MAX_JSON_BODY_BYTES) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_JSON_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/**
 * Shared body of the POST route files: cap the size (413), parse JSON (400 if invalid), build the service-role
 * deps (503 if Supabase is not configured), apply the per-address rate `rules` (429), check the visitor is
 * human when `humanCheck` is set and Turnstile is switched on (403), then apply the per-shop rules, run the
 * handler and return its JSON result.
 *
 * Per-shop rules are counted last, and only for requests that `countForShop` accepts (for example a body
 * that is a real order), so junk requests can't use up a shop's limit and lock out its customers
 * (security audit, 26 Dec 2026, finding 7). Per-address rules still count every request.
 */
export async function runJsonRoute(
  request: Request,
  slug: string,
  handler: (deps: Deps, slug: string, body: unknown) => Promise<HandlerResult>,
  rules: readonly RateRule[] = [],
  {
    humanCheck = false,
    countForShop,
  }: { humanCheck?: boolean; countForShop?: (body: unknown, slug: string) => boolean | Promise<boolean> } = {},
): Promise<NextResponse> {
  const text = await readCappedText(request);
  if (text === null) return tooLarge();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ code: 'bad_request', message: 'Request body must be valid JSON.' }, { status: 400 });
  }

  let deps: Deps;
  try {
    deps = createAdminDeps();
  } catch (e) {
    if (!(e instanceof NotConfiguredError)) throw e;
    return NextResponse.json(
      { code: 'not_configured', message: 'Online ordering is not set up yet.' },
      { status: 503 },
    );
  }

  const ipRules = rules.filter((rule) => rule.by === 'ip');
  const shopRules = rules.filter((rule) => rule.by === 'shop');
  const limited = () => {
    const result = rateLimited();
    return NextResponse.json(result.body, { status: result.status, headers: { 'Retry-After': '600' } });
  };
  try {
    if (ipRules.length > 0 && (await isRateLimited(deps.hitRateLimit, ipRules, clientIp(request), slug))) {
      return limited();
    }
    if (humanCheck && !(await passesHumanCheck(request, clientIp(request)))) {
      const failed = humanCheckFailed();
      return NextResponse.json(failed.body, { status: failed.status });
    }
    if (
      shopRules.length > 0 &&
      (!countForShop || (await countForShop(body, slug))) &&
      (await isRateLimited(deps.hitRateLimit, shopRules, clientIp(request), slug))
    ) {
      return limited();
    }
    const result = await handler(deps, slug, body);
    return NextResponse.json(result.body, { status: result.status });
  } catch (e) {
    console.error(`[api] ${request.method} ${new URL(request.url).pathname} failed`, e);
    return NextResponse.json(
      { code: 'server_error', message: 'Something went wrong. Please try again.' },
      { status: 500 },
    );
  }
}
