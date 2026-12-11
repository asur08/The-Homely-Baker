# Design skills for this project

Four outside skills, copied in so every Claude Code session on this repo can use them.
They are advice only. When one disagrees with `AGENTS.md`, `DESIGN.md` or `lib/themes.ts`,
those project files win (see "Design skills" in `AGENTS.md`).

| Folder | What it is good for | Source (commit) | Licence |
| --- | --- | --- | --- |
| `impeccable/` | `/impeccable critique` (scored UX review) and `/impeccable audit` (accessibility, speed, theming, phone layout). Also a scanner for "AI-made" looks. | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) `bc91dce` | Apache-2.0 |
| `ui-ux-pro-max/` | Checklists and a searchable library of UX rules, colours, font pairs and stack tips (`python3 scripts/search.py "<query>"`). | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) `95b29e8` | MIT |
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

## Updating

Clone the source repo at a new commit, review the diff, copy the same folder over this one, then
update the commit in the table above.
