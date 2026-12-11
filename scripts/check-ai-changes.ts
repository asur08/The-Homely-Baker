/**
 * CI safety guard for AI fix branches (claude/issue-*). Compares the branch with main and fails
 * when the change touches an off-limits area, deletes a test or switches one off.
 * Usage: npx tsx scripts/check-ai-changes.ts <base-ref>   (default origin/main)
 */
import { execFileSync } from 'node:child_process';
import { checkAiChanges, parseAddedLines, parseNameStatus } from '../lib/ai-guard/protected-paths';

const base = process.argv[2] ?? 'origin/main';
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

const files = parseNameStatus(git('diff', '--name-status', '-M', `${base}...HEAD`));
const added = parseAddedLines(git('diff', '-U0', '--no-color', `${base}...HEAD`));
const problems = checkAiChanges(files, added);

if (problems.length > 0) {
  console.error('This AI fix needs a person. The guard found:');
  for (const p of problems) console.error(`- ${p}`);
  process.exit(1);
}
console.log(`AI change guard passed (${files.length} file(s) checked against ${base}).`);
