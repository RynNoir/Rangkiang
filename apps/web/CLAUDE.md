# apps/web — Rangkiang (Next.js full stack)

Read the root `CLAUDE.md` and `docs/PRD.md` (v3.0) first. This folder is the whole product: UI, Route Handlers API, Drizzle, Gemini.

## Layout
- `data/` — sourced event data (`events/*.json`), source registry (`sources.json`), page snapshots used for the verbatim check (`source-texts/`), spelling variants (`lexicon/`).
- `src/lib/events` — Zod schema, loader, `checkData` (PRD §4.2). `npm run check:data` runs before every build.
- `src/lib/scoring.ts` — turn score. MVP scores **sentence match only** (team decision, 19 Dec 2026): character similarity after normalisation, plus missing words.
- `src/lib/role-plan.ts`, `src/lib/readiness.ts` — role plan and per-student report, computed by code.
- `src/lib/ai/` — Gemini (server only), output validated with Zod and `validateAiText`; template fallback.
- `src/db/` — Drizzle schema; migrations in `drizzle/`.
- `src/lib/auth.ts` — username + password accounts (scrypt), hashed session tokens in `sessions`. `src/proxy.ts` routes by role.
- `src/app/api/` — Route Handlers (PRD §6.4). `src/app/(guru)` teacher screens, `src/app/(siswa)` student screens, `src/app/{masuk,daftar}` sign-in.
- Recordings: audio stored in Postgres (`recordings`), transcribed by Gemini when a key is set, scored by code. The teacher gives the final grade.

## Rules
- Never write or edit Minangkabau text by hand or with AI. Import it verbatim from a registered source, keep the page snapshot in `data/source-texts/`, and record any scan correction in its `corrections`.
- Gemini only on the server; numbers come from code.
- `cacheComponents` is on: pages that read the database call `await connection()` and have a `loading.tsx`.
- Before UI changes, follow `DESIGN.md`; use the `design-intake` skill for a new visual direction.

## Commands
`npm run dev` · `npm test` · `npm run lint` · `npm run typecheck` · `npm run check:data` · `npm run db:generate` · `npm run db:migrate`
