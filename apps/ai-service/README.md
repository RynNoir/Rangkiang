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

## Auth
Protected `/internal/v1/*` endpoints require header `X-Service-Token: <AI_SERVICE_TOKEN>`.
If `AI_SERVICE_TOKEN` is empty, every protected request is rejected.
