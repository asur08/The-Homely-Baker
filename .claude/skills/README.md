# Design skills for this project

Four outside skills, copied in so every Claude Code session on this repo can use them.
They are advice only. When one disagrees with `AGENTS.md`, `DESIGN.md` or `lib/themes.ts`,
those project files win (see "Design skills" in `AGENTS.md`).

| Folder | What it is good for | Source (commit) | Licence |
| --- | --- | --- | --- |
| `impeccable/` | `/impeccable critique` (scored UX review) and `/impeccable audit` (accessibility, speed, theming, phone layout). Also a scanner for "AI-made" looks. | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) `476a2f7` (v4.13.16) | Apache-2.0 |
| `ui-ux-pro-max/` | Checklists and a searchable library of UX rules, colours, font pairs and stack tips (`python3 scripts/search.py "<query>"`). | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) `b8120d2` | MIT |
| `design-taste-frontend/` | "Taste Skill": does a page look deliberate or generic; browser checker `scripts/consistency.mjs`. | [leonxlnx/taste-skill](https://github.com/leonxlnx/taste-skill) `952435f` | MIT |
| `lenis/` | How to set up and debug Lenis smooth scroll with GSAP, Next.js and reduced motion. | [darkroomengineering/lenis](https://github.com/darkroomengineering/lenis) `5d74a65` | MIT |

## What was left out, and why

- **Taste Skill:** all `.jpg`, `.jpeg`, `.png` and `.webp` files (about 27 MB of sample and stock
  photos). They would have made the repo about 7 times bigger, and our rules ban stock photos.
  The text, scripts, SVGs and HTML samples are all here.
- **UI UX Pro Max:** its own test suite (`scripts/tests/`) and its six sibling skills
  (banner, brand, slides and so on). Only the main skill is here.
- **Impeccable:** its engine binary. The `scripts/impeccable` launcher downloads it from the
  project's GitHub releases on first use and checks it against `scripts/engine-checksums.txt`.
  Its optional editor hooks are not installed.

## Safety review (11 Dec 2026)

Each skill was read before copying in (SkillSpector was not available, so this was a manual review).
- `lenis`, `ui-ux-pro-max`: text and local data only. **APPROVE.**
- `impeccable`: downloads a pinned, checksum-verified binary from GitHub. **CAUTION** (fine to use).
  It also sends anonymous usage data and can upload audit and critique reports to impeccable.style.
  Turn usage data off on each new machine with `.claude/skills/impeccable/scripts/impeccable telemetry off`,
  and save reports in `docs/audit/` instead of using its `audit-storage` / `critique-storage write` commands.
- `design-taste-frontend`: its scripts start headless Chrome, and `photos.mjs` can fetch photos from
  Unsplash and Wikimedia. **CAUTION:** do not use the photo scripts here (no stock photos).

## Re-install (17 Dec 2026)

A 13 Dec commit had copied the *whole* Impeccable and Taste Skill repositories into these
folders (about 6,700 files, 120 MB), which pushed each `SKILL.md` down into a subfolder so
Claude Code could no longer find either skill. All three design skills were re-copied cleanly:
only each skill's own folder, at the commits in the table above, with the same exclusions as before.
What changed in the scripts since the 11 Dec review, all checked:
- `impeccable`: a guard against the launcher calling itself in a loop, Vue support in the live
  preview, and checksums for engine 0.1.51. No new network calls or secret access. Still **CAUTION**.
- `ui-ux-pro-max`: Portuguese search words and small search fixes; data link updates. Still **APPROVE**.
- `design-taste-frontend`: same commit as the 11 Dec review, no change. Still **CAUTION**.

## Updating

Clone the source repo at a new commit, review the diff, copy the same folder over this one, then
update the commit in the table above.

---

# Engineering & workflow skills for this project

Three external skill repositories were installed on **13 Dec 2026** for both **Antigravity** (`.agents/skills/`) and **Claude Code** (`.claude/skills/` + `~/.claude/skills/gstack`). `AGENTS.md`, `DESIGN.md`, and `lib/themes.ts` always take precedence if any skill disagrees.

| Source | Scope installed | Commit | Licence |
| --- | --- | --- | --- |
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | `karpathy-guidelines` copied into `.agents/skills/` & `.claude/skills/` (tracked in `skills-lock.json`) | `2c60614` | MIT |
| [mattpocock/skills](https://github.com/mattpocock/skills) | 29 skills (`20 engineering`, `7 productivity`, plus `git-guardrails-claude-code` and `setup-pre-commit` from `misc/`) copied into `.agents/skills/` & `.claude/skills/` (tracked in `skills-lock.json`) | `7dd7987` | MIT |
| [garrytan/gstack](https://github.com/garrytan/gstack) | Packs `core,design,release` (25 skills + `gstack` router) installed at `~/.claude/skills/gstack` (`--host claude --team`) & `~/.gemini/antigravity-cli/skills` (`--host agy`), with lightweight rendered Antigravity skills copied into `.agents/skills/gstack*` and optional team bootstrap in `CLAUDE.md` | `2f2e799` | MIT |

## What was left out, and why

- **`mattpocock/skills`:** omitted `deprecated/`, `in-progress/` drafts (`chief-of-staff`, `claude-handoff`, `loop-me`, `perfect-docs`, `setup-ts-deep-modules`, `software-factory`, `writing-*`), and unrelated `misc/` (`scaffold-exercises`, `migrate-to-shoehorn`) to stay within Antigravity's 20K customization token budget.
- **`garrytan/gstack`:** omitted `ios` (this is a Next.js web app), `gbrain`, `ops`, `dev-tools`, and `browser` packs by default, and kept compiled binaries/`node_modules`/Chromium out of the project repo (runtime lives at `~/.claude/skills/gstack` and `~/.gemini/antigravity-cli/skills/gstack`; `--no-browser` skipped Playwright Chromium download until a browser skill is first run). Note: `./setup` installed verified Bun `1.4.4` at `~/.local/share/gstack-bun/1.4.4` and registered gstack's default Claude hooks (`destructive-guard`, `timeline-stop`) in `~/.claude/settings.json`.
