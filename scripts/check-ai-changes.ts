/**
 * CI safety guard for AI fix branches (claude/issue-*). Compares the branch with main and fails
 * when the change touches an off-limits area, deletes a test or switches one off.
 * Usage: npx tsx scripts/check-ai-changes.ts <base-ref>   (default origin/main)
 */
import { execFileSync } from 'node:child_process';
import { checkAiChanges, parseDiffLines, parseNameStatus } from '../lib/ai-guard/protected-paths';

// CI runs this file from a copy of main, against the branch's checkout, so a branch can't change
// the guard it is checked by (security audit, findings 12 and 32). Every git call asks for plain
// text: raw file names (-z, core.quotePath off), and no .gitattributes "binary" or filters, so a
// branch can't hide a change from it (findings 12, 14, 19).
const base = process.argv[2] ?? 'origin/main';
const git = (...args: string[]) =>
  execFileSync('git', ['-c', 'core.quotePath=false', '-c', 'diff.noprefix=false', ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });

const files = parseNameStatus(git('diff', '--name-status', '-z', '-M', '--no-ext-diff', `${base}...HEAD`));
const { added, removed } = parseDiffLines(
  git('diff', '-U0', '--no-color', '--text', '--no-ext-diff', '--no-textconv', `${base}...HEAD`),
);
const problems = checkAiChanges(files, added, removed);

if (problems.length > 0) {
  console.error('This AI fix needs a person. The guard found:');
  for (const p of problems) console.error(`- ${p}`);
  process.exit(1);
}
console.log(`AI change guard passed (${files.length} file(s) checked against ${base}).`);
