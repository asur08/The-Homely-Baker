import { buildIssue } from '@/lib/bug-report/issue';
import { BugReportSchema } from '@/lib/bug-report/schema';
import type { IssueSink } from '@/lib/server/github-issues';
import type { HandlerResult } from '@/lib/server/handler-utils';

/** Checks a problem report, removes personal details and files it as a ticket. */
export async function handleBugReport(sink: IssueSink, body: unknown, now = new Date()): Promise<HandlerResult> {
  const parsed = BugReportSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      status: 400,
      body: { code: 'invalid', message: first?.message ?? 'Please check the form and try again.' },
    };
  }
  // A filled-in hidden field means a bot: answer as if it worked and file nothing.
  if (parsed.data.website) return { status: 201, body: { ok: true, reference: 0 } };

  const { number } = await sink.create(buildIssue(parsed.data, now));
  return { status: 201, body: { ok: true, reference: number } };
}
