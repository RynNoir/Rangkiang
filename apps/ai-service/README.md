# AI Service (FastAPI + Gemini)

Owner: AI/LLM Engineer. Called only by Laravel, never by the frontend.

## Setup
```bash
cd apps/ai-service
python3 -m venv .venv
.venv/bin/pip install -e '.[dev]'
cp .env.example .env   # fill GEMINI_API_KEY and AI_SERVICE_TOKEN
```

## Run
```bash
.venv/bin/uvicorn app.main:app --reload --port 8001
curl http://localhost:8001/internal/v1/health
```
Swagger UI: http://localhost:8001/docs

## Check Gemini connection
```bash
.venv/bin/python -m app.gemini
```

## Test
```bash
.venv/bin/pytest -q
```

## Internal API (for Laravel)
Full request/response schemas: Swagger UI at `/docs`, raw OpenAPI at `/openapi.json`.
Field names follow `docs/PRD.md` section 8. This is a proposal until the team freezes `packages/api-contracts/`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/internal/v1/health` | none | Liveness + whether Gemini is configured |
| POST | `/internal/v1/query` | token | Knowledge Assistant |
| POST | `/internal/v1/events/generate` | token | Event Planner (validated, auto-revised) |
| POST | `/internal/v1/expressions/generate` | token | Petatah-Petitih / Pasambahan |

Protected endpoints require header `X-Service-Token: <AI_SERVICE_TOKEN>` (same value in Laravel's `.env`).
If `AI_SERVICE_TOKEN` is empty, every protected request is rejected. Unknown request fields are rejected (422).

Success: `{"success": true, "data": {...}}`. Errors: `{"success": false, "error": {"code", "message", "details"}}`.

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | Missing or wrong service token |
| 422 | `VALIDATION_ERROR` | Invalid input; `details.errors[].loc` names the field |
| 503 | `AI_SERVICE_UNAVAILABLE` | Gemini failed, timed out, or returned invalid output |

Example:
```bash
curl -X POST http://localhost:8001/internal/v1/events/generate \
  -H "X-Service-Token: $AI_SERVICE_TOKEN" -H "Content-Type: application/json" \
  -d '{"event_type":"Makan Bajamba","education_level":"SD","class":"V","participants":90,
       "duration_minutes":180,"budget":2000000,"objective":"Mengenalkan tradisi dan nilai kebersamaan"}'
```

Behaviour Laravel can rely on:
- `events/generate`: budget totals, rundown durations and group sums are computed by code, not the LLM.
  `data.validation.passed=false` (HTTP 200) means the plan still breaks a constraint after 2 auto-revisions;
  show `validation.violations` and `validation.warnings` to the teacher.
- `query`: `confidence_label` is `source_supported` or `not_found`; `sources` only ever contains retrieved documents.
- `expressions/generate`: `mode=creative` output has `verification_status=ai_generated` and a label; `mode=verified` returns only validator-approved catalogue expressions (`app.validate`) and `not_found` when none matches.
- Latency: typically 5–10 s; worst case about 3 × `GEMINI_TIMEOUT_SECONDS` for an event plan. Set Laravel's HTTP timeout accordingly.

## Knowledge database (schema `knowledge`)
Draft migration: `db/migrations/001_knowledge_schema.sql` (PostgreSQL 17 + pgvector, PRD 5.3).
Tables: `documents`, `document_chunks` (Indonesian full-text index), `embeddings` (`vector(768)`, HNSW cosine),
`cultural_entities`, `cultural_relationships`, `cultural_expressions`, `source_references`, `validation_records`.

Rules enforced by the database:
- A row can only be `verified` if it points at a `validation_records` row (a real validator).
- `ai_generated` expressions can never be `verified`.
- Relationships require `source_id` (a document), `confidence` in 0..1, and a known `relation_type`; they start `unverified`.

The database is the team's shared Postgres (schemas `app` and `knowledge`), see `docs/DATABASE.md`.
From the repo root:
```bash
docker compose -f infra/docker-compose.yml run --rm knowledge-migrate   # start postgres, apply db/migrations
gunzip -c apps/ai-service/db/seed/knowledge_data.sql.gz \
  | docker compose -f infra/docker-compose.yml exec -T postgres \
    psql -q -U pasambahan -d pasambahan -v ON_ERROR_STOP=1 --single-transaction   # load the knowledge snapshot
```
Then set `KNOWLEDGE_DATABASE_URL=postgresql://pasambahan:pasambahan@127.0.0.1:5432/pasambahan` in `apps/ai-service/.env`.

`db/seed/knowledge_data.sql.gz` holds the ingested sources, chunks, embeddings and AI-extracted graph (all
`unverified`), so teammates need no Gemini key to get retrieval working. Loading it replaces everything in
schema `knowledge` and leaves schema `app` alone; it is safe to repeat. Refresh it after re-running ingest or graph:
```bash
docker compose -f infra/docker-compose.yml exec -T postgres pg_dump -U pasambahan -d pasambahan \
  --data-only --schema=knowledge --no-owner --no-privileges > /tmp/knowledge.sql
```
then prepend the `TRUNCATE` header from the current snapshot and gzip it to the same path.

Database tests: `KNOWLEDGE_DATABASE_URL=postgresql://pasambahan:pasambahan@127.0.0.1:5432/pasambahan .venv/bin/pytest -q`
(they roll back or use unique names).

## Ingestion
`data/sources/*.md` -> 200-word chunks (40-word overlap, never crossing a page marker) -> `gemini-embedding-001` (768 dims) -> Postgres.
```bash
.venv/bin/python -m app.ingest   # needs KNOWLEDGE_DATABASE_URL; unchanged sources are skipped
```
Free tier embeds about 100 texts per minute; the CLI waits and retries automatically.
Retrieval is hybrid: vector search + Indonesian keyword search, fused by reciprocal rank (`app/retrieval.py`).

## Knowledge graph
```bash
.venv/bin/python -m app.graph   # after app.ingest; unchanged documents are skipped
```
Gemini proposes entities and relations per batch of 6 chunks; code keeps a relation only if its quote appears
verbatim in the cited chunk, both ends are extracted entities, and the type is allowed (`VALIDATED_BY` is never
AI-extracted). Stored relations are `extracted_by='ai'`, `unverified`, with page + quote in `source_references`.
`retrieve()` adds one-hop facts from entities named in the query; `/query` returns those entities first in `related_entities`.

## Expression catalogue and validation (verified mode)
```bash
.venv/bin/python -m app.catalog                      # after app.ingest; unchanged documents are skipped
.venv/bin/python -m app.validate list                # unverified expressions with document and page
.venv/bin/python -m app.validate decide 12 verified --validator "Nama Lengkap" --role "guru senior BAM" --notes "..."
```
`app.catalog` asks Gemini for petatah-petitih, pantun and pasambahan lines quoted in each chunk and keeps one only if
it appears verbatim there; rows are `origin='traditional'`, `unverified`, with page + quote in `source_references`.
`app.validate` is the only way to reach `verified`: it writes a `validation_records` row (name, role, decision, notes)
and applies it (`rejected` hides the row, `needs_revision` keeps it unverified). Record only decisions a real person made.
`mode=verified` serves verified rows whose text, meaning or usage matches the context; it never falls back to
unverified or unrelated expressions. Re-running the catalogue never deletes a row a validator decided on.

## Current limitation
- Graph traversal is one hop. A verbatim quote proves the text exists, not that it states the relation; relations stay `unverified` for validator review. Model confidence is often 1.0 and should not be read as accuracy.
- All sources are `unverified` until a validator signs them off, so answers and scripts are labelled accordingly.
- Verified mode returns `not_found` until a validator approves catalogue rows with `app.validate`.
- Sources with `pdf_page` markers return `page: null` (no printed page number is guessed).
