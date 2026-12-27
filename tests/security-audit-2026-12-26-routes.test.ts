import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Route-level fixes from the 26 Dec 2026 security audit (numbers are the report's findings).

const hits = new Map<string, number>();
const hitRateLimit = vi.fn(async (key: string, limit: number) => {
  const n = (hits.get(key) ?? 0) + 1;
  hits.set(key, n);
  return n <= limit;
});
let human = false;

vi.mock('@/lib/server/supabase-admin', () => ({
  createAdminDeps: () => ({ hitRateLimit }),
}));
vi.mock('@/lib/server/human-check', () => ({
  passesHumanCheck: async () => human,
  humanCheckFailed: () => ({ status: 403, body: { code: 'human_check' } }),
}));

const { POST: postOrder } = await import('@/app/api/shops/[slug]/orders/route');
const { POST: postEnquiry } = await import('@/app/api/shops/[slug]/enquiries/route');
const logout = await import('@/app/(platform)/logout/route');

const ctx = { params: Promise.resolve({ slug: 'amma' }) };
const junk = (ip: string) =>
  new Request('http://localhost/api/shops/amma/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: '{}',
  });
const shopCount = (name: string) => hits.get(`${name}:shop:amma`) ?? 0;

beforeEach(() => {
  hits.clear();
  human = false;
});

describe('7: junk requests cannot use up a shop\'s order limit', () => {
  it('requests without the human check are never counted against the shop', async () => {
    for (let i = 0; i < 40; i++) await postOrder(junk(`10.0.0.${i}`), ctx);
    expect(shopCount('orders')).toBe(0);
  });

  it('a human\'s request with a broken body is not counted either', async () => {
    human = true;
    for (let i = 0; i < 40; i++) {
      const r = await postOrder(junk(`10.0.1.${i}`), ctx);
      expect(r.status).not.toBe(429);
    }
    expect(shopCount('orders')).toBe(0);
    await postEnquiry(junk('10.0.2.1'), ctx);
    expect(shopCount('enquiries')).toBe(0);
  });

  it('still limits each address, counted before anything else', async () => {
    let refused = 0;
    for (let i = 0; i < 15; i++) if ((await postOrder(junk('10.9.9.9'), ctx)).status === 429) refused++;
    expect(refused).toBe(5);
  });
});

describe('22, 23, 35: logging out', () => {
  const request = (method: string, headers: Record<string, string>) =>
    new Request('https://www.thehomelybaker.com/logout', { method, headers }) as unknown as Parameters<typeof logout.POST>[0];

  it('refuses a log-out sent from another site', async () => {
    expect((await logout.POST(request('POST', { 'sec-fetch-site': 'cross-site' }))).status).toBe(403);
    expect((await logout.POST(request('POST', { origin: 'https://evil.example' }))).status).toBe(403);
    expect((await logout.POST(request('POST', {}))).status).toBe(403);
  });

  it('logs out from our own page and goes to the login page', async () => {
    const r = await logout.POST(request('POST', { 'sec-fetch-site': 'same-origin' }));
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe('https://www.thehomelybaker.com/login');
  });

  it('the kitchen logs out with the button that turns phone alerts off first', () => {
    const header = readFileSync('components/kitchen/KitchenHeader.tsx', 'utf8');
    expect(header).toContain('<LogoutButton');
    expect(header).not.toContain('href="/logout"');
    expect(readFileSync('lib/push-client.ts', 'utf8')).toContain('subscription.unsubscribe()');
  });
});

describe('settings files', () => {
  it('8: the customer-report form starts as needs-review, never with the AI label', () => {
    const template = readFileSync('.github/ISSUE_TEMPLATE/customer-report.yml', 'utf8');
    expect(template).toMatch(/^labels: \[needs-review\]$/m);
  });

  it('9-11, 13, 21: the AI works read-only, reads no comments and cannot push or post', () => {
    const workflow = readFileSync('.github/workflows/ai-bug-investigator.yml', 'utf8');
    const investigate = workflow.slice(workflow.indexOf('  investigate:'), workflow.indexOf('  publish:'));
    expect(investigate).toContain('persist-credentials: false');
    expect(investigate).not.toMatch(/contents: write|id-token|actions: write|issues: write/);
    expect(investigate).not.toContain('--comments');
    expect(investigate).not.toMatch(/Bash\(git push|Bash\(gh issue comment|Bash\(gh pr create/);
    expect(investigate).toContain('Read(.git/**)');
    expect(workflow).toContain('git push origin "HEAD:refs/heads/$BRANCH"');
  });

  it('12, 32: CI runs the guard from main, against the branch', () => {
    const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
    expect(ci).toContain('ref: main');
    expect(ci).toContain('../trusted/scripts/check-ai-changes.ts origin/main');
    expect(ci).not.toMatch(/working-directory: branch\n\s+run: npm ci/);
  });

  it('20: AI fix branches get no Vercel preview', () => {
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as { git?: { deploymentEnabled?: Record<string, boolean> } };
    expect(vercel.git?.deploymentEnabled?.['claude/issue-*']).toBe(false);
  });

  it('3, 4: the repo\'s auth settings ask people to confirm their email', () => {
    const config = readFileSync('supabase/config.jsonc', 'utf8');
    const email = config.slice(config.indexOf('"email": {'));
    expect(email).toMatch(/"enable_confirmations": true/);
  });
});
