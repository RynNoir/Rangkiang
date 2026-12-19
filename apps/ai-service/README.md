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
- `expressions/generate`: `mode=creative` output has `verification_status=ai_generated` and a label; `mode=verified` returns `not_found` when no validated expression exists.
- Latency: typically 5–10 s; worst case about 3 × `GEMINI_TIMEOUT_SECONDS` for an event plan. Set Laravel's HTTP timeout accordingly.

## Current limitation
The knowledge base (pgvector + graph) is not built yet, so retrieval returns nothing:
`query` answers `not_found`, verified expressions return `not_found`, and event plans mark every cultural script `unverified`.
