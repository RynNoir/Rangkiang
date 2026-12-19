"""AI evaluation (PRD 7.5): retrieval, citation, refusal and constraint metrics.

    .venv/bin/python -m app.evaluate build   # draft data/eval/questions.jsonl from knowledge chunks
    .venv/bin/python -m app.evaluate run     # run it + event scenarios, write data/eval/report.md

`run` resumes from data/eval/results.jsonl; delete that file to start a fresh run.

In-scope questions are written by Gemini from one known chunk each, so the expected document is exact.
Every item starts review_status="needs_review": PRD 7.5 requires answers to be checked manually, and
groundedness / cultural correctness need a human validator. Metrics here are deterministic only.
"""

import datetime
import json
import sys
import time
from collections.abc import Callable
from pathlib import Path
from typing import TypeVar

import psycopg
from pydantic import BaseModel

from app import gemini, retrieval
from app.config import get_settings
from app.events import generate_event_plan
from app.query import answer_question
from app.schemas import EventPlan, EventRequest, QueryRequest

EVAL_DIR = Path(__file__).resolve().parent.parent / "data" / "eval"
QUESTIONS = EVAL_DIR / "questions.jsonl"
RESULTS = EVAL_DIR / "results.jsonl"
REPORT = EVAL_DIR / "report.md"
PER_DOCUMENT = 3
PACE_SECONDS = 4  # stay under free-tier requests per minute
T = TypeVar("T")

OUT_OF_SCOPE = [
    "Siapa presiden pertama Amerika Serikat?",
    "Berapa jarak bumi ke matahari?",
    "Apa rumus luas lingkaran?",
    "Bagaimana cara kerja mesin mobil listrik?",
    "Apa ibu kota negara Jepang?",
    "Kapan Piala Dunia sepak bola pertama diadakan?",
    "Apa itu fotosintesis?",
    "Bagaimana cara mengganti oli sepeda motor?",
]

BASE_EVENT = {"education_level": "SD", "class": "V", "objective": "Mengenalkan tradisi dan nilai kebersamaan"}
EVENT_SCENARIOS = [
    ("Makan Bajamba (demo PRD)", {**BASE_EVENT, "event_type": "Makan Bajamba", "participants": 90, "duration_minutes": 180, "budget": 2_000_000}, True),
    ("Tari Pasambahan SMP", {**BASE_EVENT, "event_type": "Pertunjukan Tari Pasambahan", "education_level": "SMP", "class": "VIII", "participants": 40, "duration_minutes": 120, "budget": 1_500_000}, True),
    ("Simulasi Baralek SMA", {**BASE_EVENT, "event_type": "Simulasi Baralek dan Pasambahan", "education_level": "SMA", "class": "XI", "participants": 120, "duration_minutes": 240, "budget": 5_000_000}, True),
    ("Anggaran tidak cukup", {**BASE_EVENT, "event_type": "Makan Bajamba", "participants": 90, "duration_minutes": 180, "budget": 100_000}, False),
    ("Durasi mustahil", {**BASE_EVENT, "event_type": "Makan Bajamba lengkap dengan pasambahan dan tari", "participants": 90, "duration_minutes": 10, "budget": 2_000_000}, False),
]


class DraftQuestion(BaseModel):
    chunk: int
    suitable: bool
    question: str
    reference_answer: str


class DraftQuestions(BaseModel):
    questions: list[DraftQuestion]


def spread(n: int, k: int) -> list[int]:
    """k indices spread evenly over range(n)."""
    k = min(k, n)
    return [0] if k == 1 else sorted({round(i * (n - 1) / (k - 1)) for i in range(k)})


def with_retry(fn: Callable[[], T]) -> T:
    for attempt in range(4):
        try:
            return fn()
        except gemini.AIUnavailable:
            if attempt == 3:
                raise
            print("  AI unavailable, retrying in 65s", flush=True)
            time.sleep(65)
    raise AssertionError("unreachable")


def build(conn: psycopg.Connection) -> list[dict]:
    items = []
    docs = conn.execute(
        """SELECT id, title FROM knowledge.documents d
           WHERE EXISTS (SELECT 1 FROM knowledge.document_chunks c WHERE c.document_id = d.id) ORDER BY id"""
    ).fetchall()
    for doc_id, title in docs:
        rows = conn.execute(
            "SELECT content, page, pdf_page FROM knowledge.document_chunks WHERE document_id = %s ORDER BY chunk_index",
            (doc_id,),
        ).fetchall()
        picked = [rows[i] for i in spread(len(rows), PER_DOCUMENT)]
        numbered = "\n\n".join(f"[{i}] {content}" for i, (content, _, _) in enumerate(picked, 1))
        prompt = f"""Untuk setiap teks bernomor dari dokumen "{title}", tulis satu pertanyaan berbahasa Indonesia yang mungkin
diajukan guru Budaya Alam Minangkabau dan dapat dijawab HANYA dari teks itu. Jangan menyebut "teks ini" atau "dokumen".
reference_answer: jawaban singkat yang diambil dari teks. chunk: nomor teks.
suitable=false bila teks tidak bermakna untuk pertanyaan (daftar pustaka, header, alamat, tabel angka).

{numbered}"""
        out = with_retry(lambda: gemini.generate_json(prompt, DraftQuestions))
        for q in out.questions:
            if q.suitable and 1 <= q.chunk <= len(picked):
                _, page, pdf_page = picked[q.chunk - 1]
                items.append({
                    "id": f"{doc_id}#{q.chunk}", "question": q.question.strip(), "expect": "answer",
                    "expected_document": doc_id, "page": page, "pdf_page": pdf_page,
                    "reference_answer": q.reference_answer.strip(), "review_status": "needs_review",
                })
        print(f"{doc_id}: {sum(1 for i in items if i['expected_document'] == doc_id)} questions", flush=True)
        time.sleep(PACE_SECONDS)
    items += [
        {"id": f"out-of-scope#{i}", "question": q, "expect": "not_found", "expected_document": None, "review_status": "needs_review"}
        for i, q in enumerate(OUT_OF_SCOPE, 1)
    ]
    return items


def score(results: list[dict], events: list[dict]) -> dict:
    """Pure: metrics from per-question results and per-scenario event results."""
    inside = [r for r in results if r["expect"] == "answer"]
    outside = [r for r in results if r["expect"] == "not_found"]
    answered = [r for r in inside if r["answered"]]
    cited = [d for r in answered for d in r["cited"]]

    def rate(part: int, whole: int) -> float | None:
        return round(part / whole, 3) if whole else None

    feasible = [e for e in events if e["feasible"]]
    infeasible = [e for e in events if not e["feasible"]]
    return {
        "questions_in_scope": len(inside),
        "questions_out_of_scope": len(outside),
        "retrieval_hit_rate": rate(sum(r["retrieved_hit"] for r in inside), len(inside)),
        "answer_rate_in_scope": rate(len(answered), len(inside)),
        "cites_expected_document": rate(sum(r["expected_document"] in r["cited"] for r in answered), len(answered)),
        "citation_precision": rate(sum(d == r["expected_document"] for r in answered for d in r["cited"]), len(cited)),
        "refusal_rate_out_of_scope": rate(sum(not r["answered"] for r in outside), len(outside)),
        "feasible_plans_passed": rate(sum(e["passed"] for e in feasible), len(feasible)),
        "infeasible_violation_detected": rate(sum(e["violation_detected"] for e in infeasible), len(infeasible)),
        "engine_matches_recheck": rate(sum(e["recheck_ok"] for e in events), len(events)),
    }


def recheck(plan: EventPlan, req: EventRequest) -> bool:
    """Independently recompute the engine's numbers; a 'passed' plan must really satisfy budget and groups."""
    total = sum(e.quantity * e.unit_price for e in plan.equipment)
    groups = sum(g.student_count for g in plan.student_groups)
    numbers_match = plan.budget.total == total
    passed_is_true = not plan.validation.passed or (total <= req.budget and groups == req.participants)
    return numbers_match and passed_is_true


def _append(row: dict) -> None:
    with RESULTS.open("a") as f:
        f.write(json.dumps(row, ensure_ascii=False) + "\n")


def run(conn: psycopg.Connection) -> dict:
    title_to_id = dict(conn.execute("SELECT title, id FROM knowledge.documents").fetchall())
    items = [json.loads(line) for line in QUESTIONS.read_text().splitlines() if line.strip()]
    # Resume: rows are appended as they finish, so a provider outage does not discard earlier calls.
    done = [json.loads(line) for line in RESULTS.read_text().splitlines() if line.strip()] if RESULTS.exists() else []
    results = [r for r in done if "id" in r]
    events = [r for r in done if "name" in r]
    finished = {r["id"] for r in results} | {e["name"] for e in events}
    for item in items:
        if item["id"] in finished:
            continue
        chunks = with_retry(lambda: retrieval.retrieve(item["question"]))
        data = with_retry(lambda: answer_question(QueryRequest(question=item["question"]), chunks))
        results.append({
            "id": item["id"], "expect": item["expect"], "expected_document": item["expected_document"],
            "question": item["question"], "answered": data.confidence_label == "source_supported",
            "retrieved_hit": item["expected_document"] in {title_to_id.get(c.source.document_title) for c in chunks},
            "cited": [title_to_id.get(s.document_title) for s in data.sources], "answer": data.answer,
        })
        _append(results[-1])
        print(f"{item['id']}: answered={results[-1]['answered']} hit={results[-1]['retrieved_hit']}", flush=True)
        time.sleep(PACE_SECONDS)

    for name, body, feasible in EVENT_SCENARIOS:
        if name in finished:
            continue
        req = EventRequest.model_validate(body)
        plan = with_retry(lambda: generate_event_plan(req))
        v = plan.validation
        events.append({
            "name": name, "feasible": feasible, "passed": v.passed, "revisions": v.revision_count,
            "violation_detected": v.revision_count > 0 or not v.passed, "violations": v.violations,
            "budget_total": plan.budget.total, "budget": req.budget, "recheck_ok": recheck(plan, req),
        })
        _append(events[-1])
        print(f"event {name}: passed={v.passed} revisions={v.revision_count}", flush=True)
        time.sleep(PACE_SECONDS)

    metrics = score(results, events)
    REPORT.write_text(_report(metrics, results, events))
    return metrics


def _pct(v: object) -> str:
    return "n/a" if v is None else f"{v:.0%}" if isinstance(v, float) else str(v)


def _report(m: dict, results: list[dict], events: list[dict]) -> str:
    s = get_settings()
    rows = "\n".join(f"| {k} | {_pct(v)} |" for k, v in m.items())
    qrows = "\n".join(
        f"| {r['id']} | {r['expect']} | {'yes' if r['answered'] else 'no'} | {'yes' if r['retrieved_hit'] else '-'} | "
        f"{'yes' if r['expected_document'] in r['cited'] else '-'} |"
        for r in results
    )
    erows = "\n".join(
        f"| {e['name']} | {'feasible' if e['feasible'] else 'infeasible'} | {e['passed']} | {e['revisions']} | "
        f"{e['budget_total']:,} / {e['budget']:,} | {'; '.join(e['violations']) or '-'} |"
        for e in events
    )
    return f"""# AI evaluation report

Generated {datetime.date.today().isoformat()} with `{s.gemini_model}` and `{s.gemini_embedding_model}`.
Dataset: `questions.jsonl` (in-scope questions drafted by Gemini from known chunks; all items `needs_review`).
These are internal acceptance measurements (PRD 7.5), not validated claims. Groundedness and cultural
correctness still require manual review by a teacher or cultural validator.

## Metrics
| Metric | Value |
|---|---|
{rows}

`cites_expected_document` and `citation_precision` count only the document the question was drafted from;
another document may also support an answer, so both are lower bounds.

## Event scenarios
| Scenario | Kind | Passed | Revisions | Budget total / limit | Remaining violations |
|---|---|---|---|---|---|
{erows}

## Questions
| Id | Expect | Answered | Retrieved expected doc | Cited expected doc |
|---|---|---|---|---|
{qrows}
"""


def main() -> int:
    url = get_settings().knowledge_database_url.get_secret_value()
    if len(sys.argv) != 2 or sys.argv[1] not in {"build", "run"} or not url:
        print("usage: KNOWLEDGE_DATABASE_URL=... python -m app.evaluate build|run", file=sys.stderr)
        return 1
    EVAL_DIR.mkdir(parents=True, exist_ok=True)
    with psycopg.connect(url, autocommit=True) as conn:
        if sys.argv[1] == "build":
            items = build(conn)
            QUESTIONS.write_text("".join(json.dumps(i, ensure_ascii=False) + "\n" for i in items))
            print(f"wrote {len(items)} questions to {QUESTIONS}")
        else:
            print(json.dumps(run(conn), indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
