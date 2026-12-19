# PASAMBAHAN AI — Claude Code Project Instructions

You are working on Pasambahan AI, an AI-powered Minangkabau cultural education platform (hackathon MVP).

## Before implementing anything
1. Read `docs/PRD.md`.
2. Read `docs/ARCHITECTURE.md`, `docs/API-CONTRACT.md`, `docs/CONTRIBUTING.md` (if they exist).
3. Inspect the existing repository structure.
4. Ask which role you are assisting (FE / BE / AI) if it is not stated, and stay inside that directory:
   - FE → `apps/web` (also read `apps/web/CLAUDE.md`)
   - BE → `apps/api`
   - AI → `apps/ai-service`
5. Do not modify another engineer's owned directory.
6. Do not invent undocumented API contracts. Changes to `packages/api-contracts/` need team agreement.
7. Do not implement features outside the MVP without approval.

## Git rules — ENGINEER-AUTHORED COMMITS (WAJIB)
Claude may commit and push for the engineer, but GitHub must show only the engineer's account.
Claude must never appear as an author or co-author.

- Claude may run `git add`, `git commit`, and `git push` on the engineer's current feature branch.
- Commits use the engineer's own git config (`user.name` / `user.email`). Never pass `--author`, never set `GIT_AUTHOR_*` / `GIT_COMMITTER_*`.
- **Never add `Co-Authored-By: Claude`, "Generated with Claude Code", or any AI attribution** to commit messages, PR descriptions, code comments, or docs.
- Stage files by explicit path; never `git add .` or `git add -A`. Check `git status` first so `.env` and secrets are never committed.
- **Never run `git merge`, `git rebase`, `git tag`, `git push --force`, or `gh pr merge`.** Merging into `develop`/`main` stays with the engineers via reviewed PRs.
- Do not change git config, remotes, credentials, or GitHub auth.
- Commit messages follow the convention (e.g. `feat(ai): implement cultural graph retrieval`). After pushing, report the changed files and the commit hash.
- Work only on the engineer's current feature branch; never on `main`.

## Project architecture
- Frontend: Next.js App Router + TypeScript + Tailwind + shadcn/ui.
- Backend: Laravel REST API + Sanctum.
- AI Service: Python FastAPI + Gemini + pgvector.
- Database: PostgreSQL, schema `app` (BE) and schema `knowledge` (AI).
- AI architecture: Cultural Constraint-Aware GraphRAG.
- Flow: Frontend → Laravel → FastAPI → PostgreSQL/Gemini. Frontend never calls Gemini or FastAPI directly.

## Engineering rules
- Follow existing project conventions; strict TypeScript in the frontend.
- Validate API input and output; Pydantic for AI service schemas.
- Keep AI generation separate from deterministic validation (constraint engine is code, not LLM).
- Keep cultural source provenance. Never fabricate citations or page numbers.
- Never mark AI-generated expressions as verified traditional expressions.
- Secrets only in environment variables. Never read, print, or commit `.env` files.
- Implement error and loading states. Add tests for critical business logic.
- Keep changes focused and small.

## Skills available in `.claude/skills/`
- `brainstorming` → before designing a new feature.
- `writing-plans` → turn a spec into a step-by-step plan.
- `test-driven-development` → constraint engine, budget/participant/schedule validators.
- `systematic-debugging` → any bug or failing test.
- `verification-before-completion` → run tests/linters before saying something works.
- `requesting-code-review` / `receiving-code-review` → before handing work to a teammate's PR review.
- `frontend-design` + `design-intake` → any UI work (FE).
- `webapp-testing` → Playwright checks of the running web app.

## Definition of Done
- Implementation follows the PRD and API contracts.
- Relevant tests pass (show the command and output).
- No secrets exposed; no unrelated files changed.
- Documentation updated where necessary.
- Report: modified files, test results, remaining dependencies, and a suggested commit message. **Do not commit it yourself.**

Do not build the entire project in one execution. Implement only the assigned task.
