import { NextResponse } from 'next/server';
import { BugReportSchema } from '@/lib/bug-report/schema';
import { handleBugReport } from '@/lib/server/bug-report';
import { NotConfiguredError } from '@/lib/server/errors';
import { githubIssueSinkFromEnv } from '@/lib/server/github-issues';
import { readCappedText } from '@/lib/server/json-route';
import { createMemoryRateLimit } from '@/lib/server/memory-rate-limit';
import { clientIp, isRateLimited, RATE_RULES, rateLimited, type HitRateLimit } from '@/lib/server/rate-limit';
import { createAdminDeps } from '@/lib/server/supabase-admin';
import { humanCheckFailed, passesHumanCheck } from '@/lib/server/human-check';

const memoryLimit = createMemoryRateLimit();

/** The database rate limit when Supabase is set up, else the in-memory one. */
function rateLimitHit(): HitRateLimit {
  try {
    return createAdminDeps().hitRateLimit;
  } catch (e) {
    if (e instanceof NotConfiguredError) return memoryLimit;
    throw e;
  }
}

const json = (body: unknown, status: number, headers?: HeadersInit) => NextResponse.json(body, { status, headers });

/** POST /api/report: files a "Report a problem" form as a GitHub ticket (AI bug fixer, Phase 1). */
export async function POST(request: Request) {
  const text = await readCappedText(request);
  if (text === null) return json({ code: 'too_large', message: 'That report is too long.' }, 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ code: 'bad_request', message: 'Request body must be valid JSON.' }, 400);
  }

  const sink = githubIssueSinkFromEnv();
  if (!sink) {
    return json(
      { code: 'not_configured', message: 'Problem reports are not switched on yet. Please message the shop on WhatsApp.' },
      503,
    );
  }

  try {
    // Per person first; the shared ceiling counts only a human's well-formed report, so junk
    // requests can't switch the form off for everyone (audit finding 24).
    const hit = rateLimitHit();
    const tooMany = () => {
      const limited = rateLimited();
      return json(limited.body, limited.status, { 'Retry-After': '3600' });
    };
    const perPerson = RATE_RULES.reports.filter((rule) => rule.by === 'ip');
    const shared = RATE_RULES.reports.filter((rule) => rule.by === 'shop');
    if (await isRateLimited(hit, perPerson, clientIp(request), 'all')) return tooMany();
    if (!(await passesHumanCheck(request, clientIp(request)))) {
      const failed = humanCheckFailed();
      return json(failed.body, failed.status);
    }
    const report = BugReportSchema.safeParse(body);
    if (report.success && !report.data.website && (await isRateLimited(hit, shared, clientIp(request), 'all'))) {
      return tooMany();
    }
    const result = await handleBugReport(sink, body);
    return json(result.body, result.status);
  } catch (e) {
    console.error('[api] POST /api/report failed', e);
    return json({ code: 'server_error', message: 'We could not send your report. Please try again.' }, 500);
  }
}
