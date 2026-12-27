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
  // How tests, packages and git itself behave (security audit, 26 Dec 2026, findings 12 and 26).
  { pattern: /(^|\/)vitest\.config\.[cm]?[jt]s$/, why: 'which tests run' },
  { pattern: /(^|\/)tests\/(stubs|db|fixtures)\//, why: 'shared test helpers' },
  { pattern: /(^|\/)\.(gitattributes|gitmodules|npmrc|nvmrc)$/, why: 'git and package settings' },
  { pattern: /^vercel\.json$/, why: 'hosting settings' },
];

/** Branches the guard applies to (the investigator names its fix branches this way). */
export const AI_BRANCH = /^claude\/issue-\d+/;

const TEST_FILE = /^tests\/|\.test\.[cm]?[jt]sx?$/;
/** Ways to switch a test off without deleting it (skipIf and runIf too, finding 26). */
const SWITCH_OFF =
  /\b(?:it|test|describe|suite|bench)\s*\.\s*(?:skip|only|todo|skipIf|runIf|fails)\b|\bx(?:it|describe|test)\s*\(/;
/** A line that starts a test case. */
const TEST_CASE = /^\s*(?:it|test)\s*(?:\.\s*\w+\s*)?\(/;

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

/** A line the change takes out (only lines of test files matter). */
export type RemovedLine = AddedLine;

/** True for a path git could not print plainly (quoted, or with control characters). */
const oddPath = (path: string) => path.startsWith('"') || /[\u0000-\u001F\u007F\\]/.test(path);

/** Everything wrong with a change set, in plain words; empty means the guard passes. */
export function checkAiChanges(files: ChangedFile[], added: AddedLine[], removed: RemovedLine[] = []): string[] {
  const problems: string[] = [];
  for (const file of files) {
    for (const path of [file.path, file.oldPath].filter((p): p is string => Boolean(p))) {
      // A name the guard can't read plainly fails, rather than slipping past the patterns (findings 14, 19).
      if (oddPath(path)) problems.push(`${JSON.stringify(path)} has an unusual file name, so a person must check it.`);
      const hit = PROTECTED.find((rule) => rule.pattern.test(path));
      if (hit) problems.push(`${path} is off-limits for AI fixes (${hit.why}).`);
    }
    if (file.status.startsWith('D') && TEST_FILE.test(file.path)) {
      problems.push(`${file.path} is a test and was deleted.`);
    }
    // A test moved or renamed out of the test set is a deletion too (finding 26).
    if ((file.status.startsWith('R') || file.status.startsWith('C')) === false) continue;
    if (file.oldPath && TEST_FILE.test(file.oldPath) && !TEST_FILE.test(file.path)) {
      problems.push(`${file.oldPath} is a test and was moved out of the tests (${file.path}).`);
    }
  }
  for (const line of added) {
    if (TEST_FILE.test(line.path) && SWITCH_OFF.test(line.text)) {
      problems.push(`${line.path} switches a test off: "${line.text.trim().slice(0, 80)}".`);
    }
  }
  // Fewer test cases than before in a test file means tests were taken out (finding 26).
  const cases = new Map<string, number>();
  for (const line of removed) {
    if (TEST_FILE.test(line.path) && TEST_CASE.test(line.text)) cases.set(line.path, (cases.get(line.path) ?? 0) - 1);
  }
  for (const line of added) {
    if (TEST_FILE.test(line.path) && TEST_CASE.test(line.text)) cases.set(line.path, (cases.get(line.path) ?? 0) + 1);
  }
  for (const [path, change] of cases) {
    if (change < 0) problems.push(`${path} has ${-change} fewer test case(s) than before.`);
  }
  return [...new Set(problems)];
}

/**
 * Reads `git diff --name-status` output. With `-z` (what the guard script uses) fields are split on
 * NUL, so names come through raw; the tab-and-newline form is still read for older callers.
 */
export function parseNameStatus(output: string): ChangedFile[] {
  if (output.includes('\0')) {
    const parts = output.split('\0').filter((part) => part !== '');
    const files: ChangedFile[] = [];
    for (let i = 0; i < parts.length; ) {
      const status = parts[i++];
      if (status.startsWith('R') || status.startsWith('C')) {
        const oldPath = parts[i++] ?? '';
        files.push({ status, path: parts[i++] ?? oldPath, oldPath });
      } else {
        files.push({ status, path: parts[i++] ?? '' });
      }
    }
    return files;
  }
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

interface DiffLines {
  added: AddedLine[];
  removed: RemovedLine[];
}

/**
 * Reads the added and removed lines of `git diff -U0` output. A "+++ " row is a file header only
 * before a file's first "@@" hunk (each file starts again at "diff --git"), never inside a hunk,
 * so an added line that starts with "++ " can't pretend to be a new file (finding 27).
 */
export function parseDiffLines(diff: string): DiffLines {
  const result: DiffLines = { added: [], removed: [] };
  let path = '';
  let oldPath = '';
  let inHunk = false;
  for (const row of diff.split('\n')) {
    if (row.startsWith('diff --git ')) {
      inHunk = false;
      path = '';
      oldPath = '';
      continue;
    }
    if (!inHunk && row.startsWith('--- ')) {
      oldPath = row.replace(/^--- (a\/)?/, '');
      continue;
    }
    if (!inHunk && row.startsWith('+++ ')) {
      path = row.replace(/^\+\+\+ (b\/)?/, '');
      if (path === '/dev/null') path = oldPath;
      continue;
    }
    if (row.startsWith('@@')) {
      inHunk = true;
      continue;
    }
    if (!inHunk || !path) continue;
    if (row.startsWith('+')) result.added.push({ path, text: row.slice(1) });
    else if (row.startsWith('-')) result.removed.push({ path, text: row.slice(1) });
  }
  return result;
}

/** Reads the added lines of `git diff -U0` output. */
export function parseAddedLines(diff: string): AddedLine[] {
  return parseDiffLines(diff).added;
}
