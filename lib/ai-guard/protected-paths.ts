/**
 * The safety guard for fixes written by the AI bug investigator (Phase 1 of the AI bug-fix plan).
 * CI runs it on every `claude/issue-*` branch: a fix that touches these areas, deletes a test or
 * switches one off fails the check, whatever the AI was told or tricked into doing.
 */

/** Areas only a person may change: payments and money, login, customer data, the database, and the guard itself. */
export const PROTECTED: { pattern: RegExp; why: string }[] = [
  { pattern: /^supabase\//, why: 'database rules and migrations' },
  { pattern: /^lib\/auth\//, why: 'login' },
  { pattern: /^app\/\(platform\)\/(login|logout|signup)\//, why: 'login and sign-up' },
  { pattern: /^app\/api\/signup\//, why: 'sign-up' },
  { pattern: /^middleware\.ts$/, why: 'login checks on every page' },
  { pattern: /^lib\/(upi|advance|pricing|money-input|money-report|order-validation|build-order)\.ts$/, why: 'payments and money' },
  { pattern: /^lib\/repo\/payment-checks\.ts$/, why: 'payments and money' },
  { pattern: /^lib\/server\/(create-order|signup|supabase-admin|rate-limit)\.ts$/, why: 'orders, accounts and limits on the server' },
  { pattern: /^lib\/repo\/supabase[^/]*\.ts$/, why: 'customer data in the database' },
  { pattern: /^lib\/(customers|data-export|security-headers)\.ts$/, why: 'customer data and security' },
  { pattern: /^lib\/bug-report\//, why: 'removing personal details from reports' },
  { pattern: /^lib\/server\/(bug-report|github-issues|memory-rate-limit)\.ts$/, why: 'the problem report pipeline' },
  { pattern: /^app\/api\/report\//, why: 'the problem report pipeline' },
  { pattern: /^lib\/ai-guard\//, why: 'this safety guard' },
  { pattern: /^scripts\/check-ai-changes\.ts$/, why: 'this safety guard' },
  { pattern: /^\.github\//, why: 'CI, workflows and AI instructions' },
  { pattern: /^\.claude\//, why: 'AI settings' },
  { pattern: /^(CLAUDE|AGENTS)\.md$/, why: 'AI rules' },
  { pattern: /^package(-lock)?\.json$/, why: 'new or changed packages' },
  { pattern: /^\.env/, why: 'secret settings' },
];

/** Branches the guard applies to (the investigator names its fix branches this way). */
export const AI_BRANCH = /^claude\/issue-\d+/;

const TEST_FILE = /^tests\/|\.test\.[cm]?[jt]sx?$/;
/** Ways to switch a test off without deleting it. */
const SWITCH_OFF = /\b(?:it|test|describe)\s*\.\s*(?:skip|only|todo)\b|\bx(?:it|describe|test)\s*\(/;

export interface ChangedFile {
  /** git's letter: A added, M modified, D deleted, R renamed (old path is checked too). */
  status: string;
  path: string;
  oldPath?: string;
}

export interface AddedLine {
  path: string;
  text: string;
}

/** Everything wrong with a change set, in plain words; empty means the guard passes. */
export function checkAiChanges(files: ChangedFile[], added: AddedLine[]): string[] {
  const problems: string[] = [];
  for (const file of files) {
    for (const path of [file.path, file.oldPath].filter((p): p is string => Boolean(p))) {
      const hit = PROTECTED.find((rule) => rule.pattern.test(path));
      if (hit) problems.push(`${path} is off-limits for AI fixes (${hit.why}).`);
    }
    if (file.status.startsWith('D') && TEST_FILE.test(file.path)) {
      problems.push(`${file.path} is a test and was deleted.`);
    }
  }
  for (const line of added) {
    if (TEST_FILE.test(line.path) && SWITCH_OFF.test(line.text)) {
      problems.push(`${line.path} switches a test off: "${line.text.trim().slice(0, 80)}".`);
    }
  }
  return [...new Set(problems)];
}

/** Reads `git diff --name-status` output. */
export function parseNameStatus(output: string): ChangedFile[] {
  return output
    .split('\n')
    .filter(Boolean)
    .map((row) => {
      const [status, a, b] = row.split('\t');
      return status.startsWith('R') || status.startsWith('C')
        ? { status, path: b ?? a, oldPath: a }
        : { status, path: a };
    });
}

/** Reads the added lines of `git diff -U0` output. */
export function parseAddedLines(diff: string): AddedLine[] {
  const lines: AddedLine[] = [];
  let path = '';
  for (const row of diff.split('\n')) {
    if (row.startsWith('+++ ')) path = row.replace(/^\+\+\+ (b\/)?/, '');
    else if (row.startsWith('+') && path) lines.push({ path, text: row.slice(1) });
  }
  return lines;
}
