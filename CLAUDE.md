# RANGKIANG — Claude Code Project Instructions

You are working on Rangkiang: kato sambah practice and adat-event readiness for students (hackathon MVP, PRD v3.0).
One full-stack developer, helped by Claude Code.

## Before implementing anything
1. Read `docs/PRD.md` (v3.0). Older versions live in `docs/archive/` and are not binding.
2. Read `apps/web/CLAUDE.md` and `apps/web/DESIGN.md`.
3. Inspect the existing structure; follow the build order in PRD §14.
4. Do not implement features outside PRD §3 "Masuk" without approval.

## Git rules — ENGINEER-AUTHORED COMMITS (WAJIB)
Claude may commit and push for the engineer, but GitHub must show only the engineer's account.
Claude must never appear as an author or co-author.

- Claude may run `git add`, `git commit`, and `git push` on the engineer's current feature branch.
- Commits use the engineer's own git config (`user.name` / `user.email`). Never pass `--author`, never set `GIT_AUTHOR_*` / `GIT_COMMITTER_*`.
- **Never add `Co-Authored-By: Claude`, "Generated with Claude Code", or any AI attribution** to commit messages, PR descriptions, code comments, or docs.
- Stage files by explicit path; never `git add .` or `git add -A`. Check `git status` first so `.env` and secrets are never committed.
- **Never run `git merge`, `git rebase`, `git tag`, `git push --force`, or `gh pr merge`.** Merging into `develop`/`main` stays with the engineers via reviewed PRs.
- Do not change git config, remotes, credentials, or GitHub auth.
- Commit messages follow the convention (e.g. `feat(web): add role plan endpoint`). After pushing, report the changed files and the commit hash.
- Work only on the engineer's current feature branch; never on `main`.

## Project architecture (PRD §6)
- One app: `apps/web`, Next.js App Router + TypeScript strict. API = Route Handlers under `src/app/api`.
- UI: Tailwind, shadcn/ui, Motion (framer-motion), lucide-react, Poppins. Mobile first (360 px).
- Validation: Zod on every API input/output and on every Gemini output.
- Database: PostgreSQL (`infra/docker-compose.yml`) + Drizzle ORM.
- AI: `@google/genai`, server side only; model names from env. The API key never reaches the browser.
- Event and script data: `apps/web/data/` (JSON, sourced).

## Cultural source rules (PRD §4, mandatory)
- Every kato sambah / petatah-petitih text comes from a source in `apps/web/data/sources.json`, copied verbatim (original spelling kept). `npm run check:data` must pass.
- AI never writes, completes, or "fixes" Minangkabau text. Role-play lines are always read from the script data.
- Meanings written by the team or AI carry `meaning_origin: "tim" | "ai"` and are shown as "arti bebas".
- Never fabricate sources, page numbers, validator names, roles, or gala. Batagak Panghulu is always a simulation.
- Unsourced or inferred items are labelled "perlu dikonfirmasi".

## Engineering rules
- Numbers are computed by code; AI only writes narrative. Validate that every number, student name, and role id in AI text exists in its input.
- Gemini output failing Zod: retry at most 2 times, then fall back to a code template.
- Error format: `{ "success": false, "error": { "code", "message", "details" } }`.
- Secrets only in environment variables. Never read, print, or commit `.env` files.
- Loading (skeleton), empty, and error states for every screen. Respect `prefers-reduced-motion`.
- Tests for scoring, readiness, role plan, and the AI number validator.
- Keep changes focused and small.

## Skills available in `.claude/skills/`
- `design-intake` + `frontend-design` → any UI work.

## Definition of Done
- Follows the PRD; relevant tests, typecheck, lint, and `check:data` pass (show the command and output).
- No secrets exposed; no unrelated files changed.
- Documentation updated where necessary.
- Report: modified files, test results, remaining dependencies, and the commit hash when committed.

Do not build the entire project in one execution. Implement one PRD §14 step at a time.
