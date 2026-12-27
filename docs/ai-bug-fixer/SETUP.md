# AI bug fixer, Phase 1: setup

Phase 1 of the plan "AI that checks and fixes customer-reported bugs". The code is in the app;
it stays switched off until the owner does the steps below. Plan doc:
https://claude.ai/artifact/7XUZ6KbxPZHBYaTD2o4Zr3

## What is built

| Part | Where |
|---|---|
| "Report a problem" form | `/report` (main site, linked from the landing footer and the kitchen) and `/s/<shop>/report` (linked from every shop footer) |
| Report → GitHub ticket, personal details removed | `app/api/report/route.ts`, `lib/bug-report/` |
| Ticket form for support staff (WhatsApp, email, phone reports) | GitHub: New issue → "Customer report" |
| AI investigator | `.github/workflows/ai-bug-investigator.yml`, rules in `.github/ai-bug-fixer/INSTRUCTIONS.md` |
| Safety guard in CI | `lib/ai-guard/protected-paths.ts`, `scripts/check-ai-changes.ts`, job "AI fix safety guard" in `ci.yml` |

## Steps for the owner (about 15 minutes)

1. **Let the form create tickets.** On GitHub: Settings (your profile) → Developer settings →
   Personal access tokens → Fine-grained tokens → Generate. Repository access: only this repo.
   Permissions: Issues → Read and write. Nothing else. Then in Vercel → this project → Settings →
   Environment Variables, add:
   - `BUG_REPORT_GITHUB_TOKEN` = the token
   - `BUG_REPORT_GITHUB_REPO` = `asur08/kochi-bakery-platform`

   Tick **Production only** for both (not Preview), so code on an unreviewed branch can never
   read the token (security audit, 26 Dec 2026, finding 20). Redeploy. Until both are set, the form politely says reports are not switched on yet.
   The token must belong to a person with write access (not a bot), because the AI only answers
   tickets opened by people who can write to the repo.
2. **Install the Claude GitHub App** on this repository: https://github.com/apps/claude
3. **Add the AI key.** Make a separate key just for this in the Claude Console
   (https://platform.claude.com), with a monthly spend limit (the plan suggests $50). In GitHub:
   repo Settings → Secrets and variables → Actions → New repository secret:
   `ANTHROPIC_API_KEY`.
4. **Let the AI open pull requests.** Repo Settings → Actions → General → Workflow permissions →
   tick "Allow GitHub Actions to create and approve pull requests". (Without it, the AI leaves a
   ready-made link on the ticket instead and you press "Create pull request" yourself.)
5. **Protect main.** Repo Settings → Branches → Add rule for `main`: "Require a pull request before
   merging" and "Require status checks to pass" (pick "Tests, types, lint and build" and
   "AI fix safety guard"). This makes sure nothing reaches the live app without your click.
6. **Switch it on.** Repo Settings → Secrets and variables → Actions → Variables → New variable:
   `AI_BUG_FIXER` = `on`. To switch it off at any time, change it to `off`.

## How a report flows

1. Someone fills in the form. The server removes phone numbers, emails, UPI IDs, long ID numbers,
   order codes and page keys, then opens a ticket labelled `needs-review`.
2. A person reads the ticket. Only if it is a real problem report, with nothing that tries to give
   the AI orders, they add the `customer-report` label. (Anyone can fill in the form, so the AI
   never starts from a ticket nobody has read.)
3. The `customer-report` label starts the investigator. It reads the ticket, finds the code, tries to repeat the
   problem with a test, and writes a note on the ticket: what happened, how sure it is, next step.
4. If it is sure and the fix is small and outside the off-limits areas, it fixes the code on a branch
   `claude/issue-<number>`, runs all checks and opens a pull request in plain words.
5. CI runs on that branch, including the safety guard. You read the pull request and merge it, or
   close it. The AI never merges.

## Limits and known risks

- AI fix branches (`claude/issue-*`) get no Vercel preview (`vercel.json`), so unreviewed code
  never runs with the site's settings. Keep every secret (service-role key, `BUG_REPORT_GITHUB_TOKEN`,
  Resend, WhatsApp and push keys, `CRON_SECRET`) set for Production only, never Preview.
- The AI works with a read-only GitHub token and reads only the ticket itself, not its comments.
  A separate script step, with no AI, pushes its fix to `claude/issue-<number>`, opens the pull
  request and posts its note. The safety guard in CI runs from main's copy of the guard.
- Each AI run stops after 30 minutes or 60 steps. One run per ticket at a time.
- The form allows 5 reports per person per hour and 60 in total per hour.
- Off-limits for AI fixes (the guard fails the check): payments and money, login and sign-up,
  customer data and the database, the report pipeline, CI and AI settings, packages, `.env` files.
  Deleting or switching off a test also fails it.
- Ticket text comes from the public. The AI is told to treat it as a description only, its commands
  are limited to a short list, and it cannot edit CI files. Because it runs the app's tests, a very
  clever trick in a ticket could still make it misbehave inside its own run. That is why it gets a
  separate AI key with a spend limit and only this repo's short-lived GitHub access, and why main is
  protected. If a ticket ever looks like an attack, switch `AI_BUG_FIXER` off and tell us.
- Screenshots are not collected in Phase 1, because a picture can show a name or phone number that
  cannot be removed automatically.
- Names typed into the free text are not removed (only numbers, emails and IDs are). The form asks
  people not to type them.
