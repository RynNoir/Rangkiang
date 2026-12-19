import pytest
from fastapi.testclient import TestClient

from app import gemini, retrieval
from app.config import get_settings
from app.expressions import CREATIVE_LABEL
from app.main import app
from app.schemas import EventPlanDraft, PasambahanLLMDraft, PetatahDraft, QueryDraft, Source
from tests.test_constraints import draft

client = TestClient(app)
AUTH = {"X-Service-Token": "secret"}
EVENT = {
    "event_type": "Makan Bajamba",
    "education_level": "SD",
    "class": "V",
    "participants": 90,
    "duration_minutes": 180,
    "budget": 2000000,
    "objective": "Mengenalkan tradisi dan nilai kebersamaan",
}


@pytest.fixture(autouse=True)
def token(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", "secret")
    monkeypatch.setenv("KNOWLEDGE_DATABASE_URL", "")  # never hit a real DB/Gemini from these tests, whatever .env says
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def fake_llm(monkeypatch, *outputs):
    """Make gemini.generate_json return `outputs` in order; record prompts."""
    calls = []

    def fake(prompt, schema):
        calls.append(prompt)
        out = outputs[min(len(calls), len(outputs)) - 1]
        if isinstance(out, Exception):
            raise out
        return out

    monkeypatch.setattr(gemini, "generate_json", fake)
    return calls


@pytest.mark.parametrize("path", ["/internal/v1/query", "/internal/v1/events/generate", "/internal/v1/expressions/generate"])
def test_internal_endpoints_require_token(path):
    r = client.post(path, json={})
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "UNAUTHORIZED"


def test_invalid_event_returns_standard_422():
    r = client.post("/internal/v1/events/generate", json={**EVENT, "budget": 0}, headers=AUTH)
    assert r.status_code == 422
    body = r.json()
    assert body["success"] is False and body["error"]["code"] == "VALIDATION_ERROR"
    assert body["error"]["details"]["errors"][0]["loc"][-1] == "budget"


def test_event_plan_passes_first_try(monkeypatch):
    calls = fake_llm(monkeypatch, draft())
    r = client.post("/internal/v1/events/generate", json=EVENT, headers=AUTH)
    assert r.status_code == 200
    data = r.json()["data"]
    assert data["validation"]["passed"] is True
    assert data["validation"]["revision_count"] == 0
    assert data["budget"]["total"] == 1_550_000
    assert len(calls) == 1


def test_event_plan_auto_revises_then_passes(monkeypatch):
    over = draft(equipment=[{"item": "Paket", "quantity": 1, "unit_price": 3_000_000, "notes": ""}])
    calls = fake_llm(monkeypatch, over, draft())
    data = client.post("/internal/v1/events/generate", json=EVENT, headers=AUTH).json()["data"]
    assert data["validation"]["passed"] is True
    assert data["validation"]["revision_count"] == 1
    assert "melebihi anggaran" in calls[1]  # violations are fed back to the model


def test_event_plan_stops_after_two_revisions(monkeypatch):
    over = draft(equipment=[{"item": "Paket", "quantity": 1, "unit_price": 3_000_000, "notes": ""}])
    calls = fake_llm(monkeypatch, over)
    data = client.post("/internal/v1/events/generate", json=EVENT, headers=AUTH).json()["data"]
    assert len(calls) == 3
    assert data["validation"]["passed"] is False
    assert data["validation"]["revision_count"] == 2
    assert any("2 kali revisi" in w for w in data["validation"]["warnings"])


def test_gemini_failure_returns_503(monkeypatch):
    fake_llm(monkeypatch, gemini.AIUnavailable("AI provider is unavailable"))
    r = client.post("/internal/v1/events/generate", json=EVENT, headers=AUTH)
    assert r.status_code == 503
    assert r.json()["error"]["code"] == "AI_SERVICE_UNAVAILABLE"


def test_query_without_knowledge_does_not_call_llm(monkeypatch):
    calls = fake_llm(monkeypatch, AssertionError("LLM must not be called"))
    data = client.post("/internal/v1/query", json={"question": "Apa filosofi Makan Bajamba?"}, headers=AUTH).json()["data"]
    assert data["confidence_label"] == "not_found"
    assert data["sources"] == []
    assert calls == []


def test_query_only_cites_retrieved_sources(monkeypatch):
    src = Source(document_title="Buku BAM Kelas V", page=10, verification_status="verified")
    monkeypatch.setattr(retrieval, "retrieve", lambda q, limit=8: [retrieval.Chunk(source=src, text="Makan Bajamba ...")])
    fake_llm(monkeypatch, QueryDraft(answer="Jawaban", used_sources=[1, 1, 99], related_entities=["Makan Bajamba"], sufficient=True))
    data = client.post("/internal/v1/query", json={"question": "Apa filosofi Makan Bajamba?"}, headers=AUTH).json()["data"]
    assert data["confidence_label"] == "source_supported"
    assert data["sources"] == [src.model_dump()]


def test_query_insufficient_context_is_not_found(monkeypatch):
    src = Source(document_title="Buku BAM Kelas V", page=10, verification_status="verified")
    monkeypatch.setattr(retrieval, "retrieve", lambda q, limit=8: [retrieval.Chunk(source=src, text="lain")])
    fake_llm(monkeypatch, QueryDraft(answer="Tidak ditemukan.", used_sources=[1], related_entities=[], sufficient=False))
    data = client.post("/internal/v1/query", json={"question": "Apa filosofi Makan Bajamba?"}, headers=AUTH).json()["data"]
    assert data["confidence_label"] == "not_found"
    assert data["sources"] == []


def test_verified_expression_without_data_is_not_found(monkeypatch):
    fake_llm(monkeypatch, AssertionError("LLM must not be called"))
    body = {"type": "petatah_petitih", "context": "kebersamaan", "mode": "verified"}
    data = client.post("/internal/v1/expressions/generate", json=body, headers=AUTH).json()["data"]
    assert data["verification_status"] == "not_found"
    assert data["expressions"] == []


def test_creative_expression_is_labelled_and_unsourced(monkeypatch):
    item = {"text": "t", "meaning": "m", "interpretation": "i", "usage_context": "u", "reference": None}
    fake_llm(monkeypatch, PetatahDraft(expressions=[item]))
    body = {"type": "petatah_petitih", "context": "kebersamaan", "mode": "creative"}
    data = client.post("/internal/v1/expressions/generate", json=body, headers=AUTH).json()["data"]
    assert data["verification_status"] == "ai_generated"
    e = data["expressions"][0]
    assert e["label"] == CREATIVE_LABEL and e["source"] is None and e["verification_status"] == "ai_generated"


def test_unknown_field_rejected():
    r = client.post("/internal/v1/query", json={"question": "Apa itu adat?", "admin": True}, headers=AUTH)
    assert r.status_code == 422


def test_event_draft_schema_is_valid_json_schema():
    # Sent to Gemini as response_json_schema; must stay serialisable.
    assert EventPlanDraft.model_json_schema()["type"] == "object"


NASKAH = Source(document_title="Sambah Kato Manunggu (naskah pasambahan)", page=None, verification_status="unverified")
REF_TEXT = "Tangkato Mato nyalang talingo nyariang, Ujan nan bapuhun paneh nan barasa karajo nan bapangka"


def test_creative_expression_found_in_reference_is_sourced_not_ai(monkeypatch):
    monkeypatch.setattr(retrieval, "retrieve", lambda q, limit=8: [retrieval.Chunk(source=NASKAH, text=REF_TEXT)])
    items = [
        {"text": "Mato nyalang, talingo nyariang", "meaning": "m", "interpretation": "i", "usage_context": "u", "reference": 1},
        # claims the reference but the text is not in it -> must be treated as AI-generated
        {"text": "Bumi dipijak langik dijunjuang", "meaning": "m", "interpretation": "i", "usage_context": "u", "reference": 1},
    ]
    fake_llm(monkeypatch, PetatahDraft(expressions=items))
    body = {"type": "petatah_petitih", "context": "penyambutan tamu", "mode": "creative"}
    data = client.post("/internal/v1/expressions/generate", json=body, headers=AUTH).json()["data"]
    sourced, invented = data["expressions"]
    assert sourced["verification_status"] == "unverified" and sourced["source"]["document_title"] == NASKAH.document_title
    assert invented["verification_status"] == "ai_generated" and invented["source"] is None
    assert data["verification_status"] == "ai_generated"
    assert data["sources"] == [NASKAH.model_dump()]


def test_pasambahan_draft_cites_only_used_references(monkeypatch):
    monkeypatch.setattr(retrieval, "retrieve", lambda q, limit=8: [retrieval.Chunk(source=NASKAH, text=REF_TEXT)])
    fake_llm(monkeypatch, PasambahanLLMDraft(opening="o", main_script="m", closing="c", explanation="e", used_sources=[1, 7]))
    body = {"type": "pasambahan", "context": "pembukaan acara", "mode": "creative"}
    data = client.post("/internal/v1/expressions/generate", json=body, headers=AUTH).json()["data"]
    assert data["verification_status"] == "ai_generated"
    assert data["sources"] == [NASKAH.model_dump()]
    assert "used_sources" not in data["pasambahan_draft"]


def test_query_related_entities_prefer_graph(monkeypatch):
    src = Source(document_title="Buku BAM Kelas V", page=10, verification_status="unverified")
    chunks = [
        retrieval.Chunk(source=src, text="teks"),
        retrieval.Chunk(source=src, text="Relasi graf", entities=["Makan Bajamba", "Kebersamaan"]),
    ]
    monkeypatch.setattr(retrieval, "retrieve", lambda q, limit=8: chunks)
    fake_llm(monkeypatch, QueryDraft(answer="a", used_sources=[1], related_entities=["kebersamaan", "Gotong royong"], sufficient=True))
    data = client.post("/internal/v1/query", json={"question": "Apa nilai Makan Bajamba?"}, headers=AUTH).json()["data"]
    assert data["related_entities"] == ["Makan Bajamba", "Kebersamaan", "Gotong royong"]
