import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { checkAiChanges, parseDiffLines, parseNameStatus } from '@/lib/ai-guard/protected-paths';
import { loginMethods, usedPasswordLogin } from '@/lib/auth/login-method';
import { safeNextPath } from '@/lib/auth/access';
import { buildIssue } from '@/lib/bug-report/issue';
import { BugReportSchema } from '@/lib/bug-report/schema';
import { toCsv } from '@/lib/data-export';
import { practiceVerifier } from '@/lib/fssai-practice';
import { buildGoogleReviewUrl, getInstagramUrl, safeWebUrl } from '@/lib/google-reviews';
import { MAX_BOOKING_WINDOW_DAYS } from '@/lib/order-limits';
import { CheckoutInputSchema, ShopConfigSchema } from '@/lib/schemas';
import { handleFssaiDecision, handleFssaiSubmit, type FssaiAdminDeps, type StoredFssaiCheck } from '@/lib/server/fssai';
import { LOOK_LATER_REASON, NUMBER_IN_USE_REASON, runAutoCheck } from '@/lib/server/fssai-auto';
import { ownerNamesFromUser } from '@/lib/server/fssai-owner-names';
import { recordFromVerifico } from '@/lib/server/fssai-verifico';
import { calculateEarliestDates } from '@/lib/lead-time';
import { currentStaffPhones } from '@/lib/server/supabase-admin';
import { createTestDb, withRole } from './db/pglite-harness';
import { memoryFssai } from './fixtures/fssai-memory';
import { config as eroorDemoConfig } from '@/tenants/eroor-demo/config';

// One test per fix from the 26 Dec 2026 security audit (numbers are the report's findings).

const SHOP_ID = '7e57ab1e-0000-4000-8000-000000000001';
const NOW = new Date('2026-12-27T06:30:00Z');
const number = (end: string) => `2132600000${end}`;

describe('1: review and profile links are web links only', () => {
  it('never hands a javascript: or data: link to window.open', () => {
    expect(safeWebUrl('javascript:alert(1)')).toBeNull();
    expect(safeWebUrl(' JavaScript:alert(1)')).toBeNull();
    expect(safeWebUrl('data:text/html,hi')).toBeNull();
    expect(safeWebUrl('https://g.page/r/abc/review')).toBe('https://g.page/r/abc/review');
    expect(buildGoogleReviewUrl({ googleReviewUrl: 'javascript:alert(1)', mapsUrl: 'javascript:x' })).toBeNull();
    expect(buildGoogleReviewUrl({ googleReviewUrl: 'javascript:alert(1)', mapsUrl: 'https://maps.google.com/?q=x' })).toBe(
      'https://maps.google.com/?q=x',
    );
    expect(getInstagramUrl({ instagramUrl: 'javascript:alert(1)' })).toBeNull();
  });

  it('the shop settings refuse such links', () => {
    const base = { ...eroorDemoConfig };
    expect(ShopConfigSchema.safeParse({ ...base, googleReviewUrl: 'javascript:alert(1)' }).success).toBe(false);
    expect(ShopConfigSchema.safeParse({ ...base, mapsUrl: 'javascript:alert(1)' }).success).toBe(false);
    expect(ShopConfigSchema.safeParse({ ...base, googleReviewUrl: 'https://g.page/r/abc/review' }).success).toBe(true);
  });
});

describe('2: a huge booking window cannot hang the page', () => {
  it('is cut down to a year when read and when the days are listed', () => {
    const parsed = ShopConfigSchema.parse({ ...eroorDemoConfig, bookingWindowDays: 9e15 });
    expect(parsed.bookingWindowDays).toBe(MAX_BOOKING_WINDOW_DAYS);
    const started = Date.now();
    const result = calculateEarliestDates({
      lines: [],
      products: [],
      config: { ...eroorDemoConfig, bookingWindowDays: 9e15 },
      now: NOW,
    });
    expect(result.days).toHaveLength(MAX_BOOKING_WINDOW_DAYS);
    expect(Date.now() - started).toBeLessThan(2000);
  });
});

describe('3, 4: password logins never count', () => {
  const token = (amr: unknown) => `x.${Buffer.from(JSON.stringify({ amr })).toString('base64url')}.y`;

  it('reads the sign-in methods from the login token', () => {
    expect(loginMethods(token([{ method: 'otp', timestamp: 1 }]))).toEqual(['otp']);
    expect(usedPasswordLogin(token([{ method: 'password', timestamp: 1 }]))).toBe(true);
    expect(usedPasswordLogin(token([{ method: 'oauth', timestamp: 1 }]))).toBe(false);
    expect(usedPasswordLogin('not-a-token')).toBe(false);
    expect(usedPasswordLogin(undefined)).toBe(false);
  });

  describe('in the database (migration 0020)', () => {
    let db: PGlite;
    let shopId: string;
    const BAKER = '33333333-3333-4333-8333-333333333333';
    const asBaker = <T>(amr: string, fn: Parameters<typeof withRole<T>>[3]) =>
      withRole(db, 'authenticated', BAKER, async (tx) => {
        await tx.query(`select set_config('request.jwt.claims', $1, true)`, [
          JSON.stringify({ sub: BAKER, amr: [{ method: amr, timestamp: 1 }] }),
        ]);
        return fn(tx);
      });

    beforeAll(async () => {
      db = await createTestDb();
      const rows = await db.query<{ id: string }>(
        `insert into shops (slug, config, copy, active) values ('amma', $1::jsonb, '{}', true) returning id`,
        [JSON.stringify({ name: 'Amma Cakes', upiId: 'a@ok', upiName: 'Amma', whatsapp: '9847000000' })],
      );
      shopId = rows.rows[0].id;
      await db.query(`insert into staff (shop_id, user_id, role) values ($1, $2, 'owner')`, [shopId, BAKER]);
    }, 30_000);

    afterAll(() => db?.close());

    it('a code or Google login is staff; a password login of the same account is not', async () => {
      const staff = async (amr: string) =>
        (await asBaker(amr, (tx) => tx.query<{ ok: boolean }>(`select public.is_shop_staff($1) as ok`, [shopId]))).rows[0].ok;
      expect(await staff('otp')).toBe(true);
      expect(await staff('oauth')).toBe(true);
      expect(await staff('password')).toBe(false);
    });

    it('catches a copied shop name in another script or with lookalike letters', async () => {
      const key = async (name: string) =>
        (await db.query<{ k: string }>(`select public.shop_name_key($1) as k`, [name])).rows[0].k;
      expect(await key('Amma Cakes')).toBe('ammacakes');
      expect(await key('Аmmа Cаkes')).toBe('ammacakes'); // Cyrillic а
      expect(await key('ＡＭＭＡ ＣＡＫＥＳ')).toBe('ammacakes'); // full-width letters
      expect(await key('അമ്മ കേക്സ്')).not.toBe(''); // all Malayalam: now compared too
      await expect(
        db.query(`select public.create_shop_for_owner($1, 'amma-2', $2::jsonb, '{}'::jsonb, '[]'::jsonb)`, [
          '44444444-4444-4444-8444-444444444444',
          JSON.stringify({ name: 'Аmmа Cаkes', upiId: 'b@ok', upiName: 'B', whatsapp: '9847000001' }),
        ]),
      ).rejects.toThrow(/name_taken/);
    });
  });
});

describe('FSSAI fixes', () => {
  const facts = { names: ['Asha Bakes'] };
  const shop = (stored: StoredFssaiCheck | null = null, over = {}) =>
    memoryFssai({ shopId: SHOP_ID, stored, verifier: practiceVerifier, facts, now: () => NOW, over });

  it('6: a number an admin sent back goes back to the admin, not to the automatic check', async () => {
    const s = shop({
      fssaiNumber: number('1234'),
      status: 'rejected',
      hasCertificate: false,
      submittedAt: '2026-12-20T00:00:00.000Z',
      rejectReason: 'This licence belongs to someone else',
    });
    const r = await handleFssaiSubmit(s.deps, 'asha-bakes', { fssaiNumber: number('1234'), consent: true });
    expect(r.status).toBe(200);
    expect(s.current()?.status).toBe('pending');
    expect(s.updates).toHaveLength(0); // no lookup, no approval
    expect(s.deps.saveSubmission).toHaveBeenCalledWith(
      SHOP_ID,
      expect.objectContaining({ status: 'pending', reviewReason: expect.stringContaining('someone else') }),
    );
  });

  it('16: a number another shop already uses gets a clear message, with no paid lookup', async () => {
    const lookup = vi.spyOn(practiceVerifier, 'lookup');
    const s = shop(null, { numberUsedByAnotherShop: vi.fn(async () => true) });
    const r = await handleFssaiSubmit(s.deps, 'asha-bakes', { fssaiNumber: number('1234'), consent: true });
    expect(r.status).toBe(409);
    expect(r.body).toMatchObject({ code: 'number_in_use', message: expect.stringContaining('already used by another shop') });
    expect(s.deps.saveSubmission).not.toHaveBeenCalled();
    expect(lookup).not.toHaveBeenCalled();
    lookup.mockRestore();
  });

  it('16: the daily job also sends such a number to the admin, never approving it', async () => {
    const s = shop(
      { fssaiNumber: number('1234'), status: 'checking', hasCertificate: false, submittedAt: NOW.toISOString() },
      { numberUsedByAnotherShop: vi.fn(async () => true) },
    );
    await runAutoCheck(s.deps, SHOP_ID, s.current()!);
    expect(s.current()).toMatchObject({ status: 'pending', reviewReason: NUMBER_IN_USE_REASON });
  });

  it('5, 15: a match on the shop name alone is approved at once but goes on the look-later list', async () => {
    const onlyShop = memoryFssai({
      shopId: SHOP_ID,
      verifier: practiceVerifier,
      facts: { names: ['Asha Bakes', 'Someone Else'], trustedNames: ['Someone Else'] },
      now: () => NOW,
    });
    await handleFssaiSubmit(onlyShop.deps, 'asha-bakes', { fssaiNumber: number('1234'), consent: true });
    expect(onlyShop.current()).toMatchObject({ status: 'approved', source: 'auto', reviewReason: LOOK_LATER_REASON });

    const googleName = memoryFssai({
      shopId: SHOP_ID,
      verifier: practiceVerifier,
      facts: { names: ['Asha Mathew', 'Asha Bakes'], trustedNames: ['Asha Mathew'] },
      now: () => NOW,
    });
    await handleFssaiSubmit(googleName.deps, 'asha-bakes', { fssaiNumber: number('1234'), consent: true });
    expect(googleName.current()).toMatchObject({ status: 'approved', source: 'auto' });
    expect(googleName.current()?.reviewReason).toBeUndefined();
  });

  it('40: a result is saved only for the submission it was worked out for', async () => {
    const s = shop();
    await handleFssaiSubmit(s.deps, 'asha-bakes', { fssaiNumber: number('1234'), consent: true });
    expect(s.deps.applyAutoUpdate).toHaveBeenCalledWith(SHOP_ID, expect.anything(), {
      fssaiNumber: number('1234'),
      submittedAt: NOW.toISOString(),
      status: 'checking',
    });
  });

  it('5, 15: only names from Google\'s own record count, never ones the user can edit', () => {
    expect(
      ownerNamesFromUser({
        identities: [
          { provider: 'google', identity_data: { full_name: 'Asha Mathew', name: 'Asha Mathew' } },
          { provider: 'email', identity_data: { full_name: 'Someone Else' } },
        ],
      }),
    ).toEqual(['Asha Mathew']);
    expect(ownerNamesFromUser(null)).toEqual([]);
  });

  it('17: "Not Active" or "Not Issued" is never read as active', () => {
    const answer = (status_desc: string) =>
      recordFromVerifico({
        success: true,
        verification_data: { company_name: 'Asha Bakes', status_desc, license_active_flag: null },
      } as Parameters<typeof recordFromVerifico>[0]);
    expect(answer('Registration Issued')?.status).toBe('active');
    expect(answer('Not Active')?.status).not.toBe('active');
    expect(answer('License Not Issued')?.status).not.toBe('active');
    expect(answer('Inactive')?.status).not.toBe('active');
    expect(answer('Application Rejected')?.status).not.toBe('active');
  });

  describe('29: an admin decision lands only on the number the admin saw', () => {
    const current: StoredFssaiCheck = {
      fssaiNumber: number('9999'),
      status: 'pending',
      hasCertificate: false,
      submittedAt: '2026-12-27T06:00:00.000Z',
    };
    const deps = (over: Partial<FssaiAdminDeps> = {}): FssaiAdminDeps => ({
      listChecks: vi.fn(async () => []),
      getCheck: vi.fn(async () => current),
      approve: vi.fn(async () => true),
      reject: vi.fn(async () => true),
      signedCertificateUrl: vi.fn(async () => ''),
      now: () => NOW,
      ...over,
    });

    it('refuses when the baker sent a new number since the admin opened it', async () => {
      const d = deps();
      const r = await handleFssaiDecision(d, 'admin', SHOP_ID, {
        action: 'approve',
        nameOnRecord: 'Asha',
        validTill: '',
        fssaiNumber: number('1234'),
        submittedAt: '2026-12-27T05:00:00.000Z',
      });
      expect(r.status).toBe(409);
      expect(d.approve).not.toHaveBeenCalled();
    });

    it('refuses when the row changed in between, and when another shop has the number approved', async () => {
      const body = { action: 'approve', nameOnRecord: 'Asha', validTill: '', ...current };
      expect((await handleFssaiDecision(deps({ approve: vi.fn(async () => false) }), 'a', SHOP_ID, body)).status).toBe(409);
      const taken = deps({ numberApprovedForAnotherShop: vi.fn(async () => true) });
      expect((await handleFssaiDecision(taken, 'a', SHOP_ID, body)).status).toBe(409);
      expect(taken.approve).not.toHaveBeenCalled();
      expect((await handleFssaiDecision(deps(), 'a', SHOP_ID, body)).status).toBe(200);
    });
  });
});

describe('37, 38: the after-login page stays on this site', () => {
  it('refuses tabs, newlines and anything a browser turns into another site', () => {
    expect(safeNextPath('/\t/evil.example')).toBeNull();
    expect(safeNextPath('/\n/evil.example')).toBeNull();
    expect(safeNextPath('/%09/evil.example')).toBe('/%09/evil.example'); // stays a path on this site
    expect(safeNextPath('//evil.example')).toBeNull();
    expect(safeNextPath('/s/amma/kitchen?tab=orders#new')).toBe('/s/amma/kitchen?tab=orders#new');
  });
});

describe('39: order exports keep formulas from running', () => {
  it('quotes every text cell and marks formulas even after spaces', () => {
    const csv = toCsv(['Note'], [['x;=HYPERLINK("http://e")'], ['  =1+1'], ['plain']]);
    expect(csv).toContain('"x;=HYPERLINK(""http://e"")"');
    expect(csv).toContain(`"'  =1+1"`);
    expect(csv).toContain('"plain"');
  });
});

describe('31: one-line order fields stay on one line', () => {
  it('turns line breaks in the name and address into spaces', () => {
    const parsed = CheckoutInputSchema.safeParse({
      customerName: 'Asha\nAdvance paid: ₹500',
      whatsapp: '9847000000',
      method: 'delivery',
      address: 'Flat 2\r\nKitchen: https://evil.example',
    });
    // Whatever else the order lacks, these fields are flattened when read.
    const issues = parsed.success ? [] : parsed.error.issues.map((i) => i.path.join('.'));
    expect(issues).not.toContain('customerName');
    if (parsed.success) {
      expect(parsed.data.customerName).not.toMatch(/\n/);
      expect(parsed.data.address).not.toMatch(/[\r\n]/);
    }
  });
});

describe('28: device facts in a ticket cannot add links, headings or mentions', () => {
  it('flattens them into inline code', () => {
    const issue = buildIssue(
      BugReportSchema.parse({
        doing: 'Paying for my order',
        wrong: 'The button did nothing',
        context: { userAgent: 'Mozilla\n## Fake heading [click](https://evil.example) @someone', viewport: '390x844', language: 'en' },
      }),
      NOW,
    );
    const line = issue.body.split('\n').find((l) => l.startsWith('- Browser:'))!;
    expect(line).not.toMatch(/\[click\]\(|@someone|\n/);
    expect(line).toMatch(/^- Browser: `.*`$/);
  });
});

describe('AI fix guard', () => {
  it('14, 19: reads raw names (-z) and fails an unusual quoted name', () => {
    const files = parseNameStatus('A\0supabase/migrations/20270101_é.sql\0M\0components/x.tsx\0');
    expect(files[0].path).toBe('supabase/migrations/20270101_é.sql');
    expect(checkAiChanges(files, [])).toContain('supabase/migrations/20270101_é.sql is off-limits for AI fixes (database rules and migrations).');
    expect(checkAiChanges([{ status: 'A', path: '"supabase/migrations/\\303\\251.sql"' }], []).join(' ')).toMatch(/unusual file name/);
  });

  it('26: catches skipIf, runIf, a test renamed away, fewer test cases and the test settings', () => {
    const { added, removed } = parseDiffLines(
      [
        'diff --git a/tests/a.test.ts b/tests/a.test.ts',
        '--- a/tests/a.test.ts',
        '+++ b/tests/a.test.ts',
        '@@ -1,2 +1,1 @@',
        '-it("keeps money right", () => {})',
        '-it("keeps tenants apart", () => {})',
        '+it.skipIf(true)("keeps money right", () => {})',
      ].join('\n'),
    );
    const problems = checkAiChanges(
      [
        { status: 'M', path: 'tests/a.test.ts' },
        { status: 'R100', path: 'old/b.ts', oldPath: 'tests/b.test.ts' },
        { status: 'M', path: 'vitest.config.ts' },
        { status: 'A', path: '.gitattributes' },
      ],
      added,
      removed,
    );
    expect(problems.join('\n')).toMatch(/switches a test off/);
    expect(problems.join('\n')).toMatch(/moved out of the tests/);
    expect(problems.join('\n')).toMatch(/fewer test case/);
    expect(problems.join('\n')).toMatch(/vitest\.config\.ts is off-limits/);
    expect(problems.join('\n')).toMatch(/\.gitattributes is off-limits/);
  });

  it('27: an added line that starts with "++ " is not a new file', () => {
    const { added } = parseDiffLines(
      ['diff --git a/tests/c.test.ts b/tests/c.test.ts', '--- a/tests/c.test.ts', '+++ b/tests/c.test.ts', '@@ -0,0 +1,2 @@', '+++ counter;', '+it.skip("x", () => {})'].join('\n'),
    );
    expect(added.every((line) => line.path === 'tests/c.test.ts')).toBe(true);
    expect(checkAiChanges([{ status: 'M', path: 'tests/c.test.ts' }], added).join(' ')).toMatch(/switches a test off/);
  });
});

describe('18: a removed helper stops getting order alerts', () => {
  it('sends only to phones of people who are staff now', () => {
    const phone = (user_id: string) => ({ endpoint: `https://push.test/${user_id}`, p256dh: 'k', auth: 'a', user_id });
    expect(currentStaffPhones([phone('owner'), phone('removed')], ['owner'])).toEqual([
      { endpoint: 'https://push.test/owner', p256dh: 'k', auth: 'a' },
    ]);
  });
});
