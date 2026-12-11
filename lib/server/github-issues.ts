import type { NewIssue } from '@/lib/bug-report/issue';

/** Where problem reports are filed. A fake one is used in tests. */
export interface IssueSink {
  create(issue: NewIssue): Promise<{ number: number }>;
}

const REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/**
 * Files tickets with the GitHub REST API. Needs BUG_REPORT_GITHUB_TOKEN (a fine-grained token
 * with "Issues: read and write" on one repository) and BUG_REPORT_GITHUB_REPO ("owner/name").
 * Returns null while either is missing, so the form can say reports are not switched on.
 */
export function githubIssueSinkFromEnv(
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): IssueSink | null {
  const token = env.BUG_REPORT_GITHUB_TOKEN?.trim();
  const repo = env.BUG_REPORT_GITHUB_REPO?.trim();
  if (!token || !repo || !REPO.test(repo)) return null;
  return {
    async create(issue) {
      const res = await fetchImpl(`https://api.github.com/repos/${repo}/issues`, {
        method: 'POST',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'User-Agent': 'problem-report-form',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body: JSON.stringify(issue),
      });
      if (!res.ok) throw new Error(`GitHub refused the ticket (${res.status})`);
      const data = (await res.json()) as { number?: unknown };
      if (typeof data.number !== 'number') throw new Error('GitHub sent no ticket number');
      return { number: data.number };
    },
  };
}
