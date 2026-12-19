"""Knowledge graph: the deterministic gate (pure) and extraction + traversal (dev Postgres; skipped without it)."""

import os

import pytest

from app.graph import ChunkRow, ExtractionDraft, extract_document, graph_facts, valid_relations

CHUNK = ChunkRow(
    content="Makan bajamba menumbuhkan rasa kebersamaan tanpa melihat status sosial dan dilakukan pada upacara adat.",
    page=12,
    pdf_page=None,
)
ENTITIES = [
    {"name": "Makan Bajamba", "entity_type": "tradition", "description": "tradisi makan bersama"},
    {"name": "Kebersamaan", "entity_type": "value", "description": "nilai"},
    {"name": "Upacara adat", "entity_type": "custom", "description": "acara"},
]


def rel(**kw) -> dict:
    base = {
        "source": "Makan Bajamba",
        "target": "Kebersamaan",
        "relation_type": "HAS_CULTURAL_VALUE",
        "confidence": 0.9,
        "chunk": 1,
        "quote": "Makan bajamba menumbuhkan rasa kebersamaan",
    }
    return base | kw


def gate(*relations: dict) -> list:
    return valid_relations(ExtractionDraft.model_validate({"entities": ENTITIES, "relations": list(relations)}), [CHUNK])


def test_relation_with_verbatim_quote_is_kept():
    kept = gate(rel(quote="“Makan  bajamba menumbuhkan rasa KEBERSAMAAN”"))  # quotes, case, spacing tolerated
    assert [(r.relation_type, s.name, t.name) for r, s, t in kept] == [("HAS_CULTURAL_VALUE", "Makan Bajamba", "Kebersamaan")]


@pytest.mark.parametrize(
    "bad",
    [
        {"quote": "Makan bajamba berasal dari abad ketujuh"},  # not in the chunk: invented
        {"quote": "Makan bajamba"},  # too short to prove anything
        {"target": "Gotong royong"},  # not an extracted entity
        {"target": "Makan Bajamba"},  # self relation
        {"confidence": 1.4},
        {"chunk": 2},  # chunk does not exist
    ],
)
def test_unsupported_relations_are_dropped(bad):
    assert gate(rel(**bad)) == []


def test_duplicate_relations_collapse():
    assert len(gate(rel(), rel(confidence=0.5))) == 1


def test_validated_by_cannot_be_extracted_by_ai():
    with pytest.raises(ValueError):
        ExtractionDraft.model_validate({"entities": ENTITIES, "relations": [rel(relation_type="VALIDATED_BY")]})


# ---------- database ----------

psycopg = pytest.importorskip("psycopg")
URL = os.environ.get("KNOWLEDGE_DATABASE_URL")
db = pytest.mark.skipif(not URL, reason="KNOWLEDGE_DATABASE_URL not set")


@pytest.fixture
def conn():
    with psycopg.connect(URL) as c:
        c.execute(
            """INSERT INTO knowledge.documents (id, title, url, license, source_type, accessed, metadata)
               VALUES ('test-graph-doc', 'Dokumen Graf Uji', 'https://example.org', 'CC BY', 'other', '2026-12-19',
                       '{"content_sha256": "abc"}')"""
        )
        c.execute(
            "INSERT INTO knowledge.document_chunks (document_id, chunk_index, content, page) VALUES ('test-graph-doc', 0, %s, 12)",
            (CHUNK.content,),
        )
        yield c
        c.rollback()


def fake_generate(prompt, schema):
    return ExtractionDraft.model_validate(
        {
            # Unique names so real graph data in the dev DB never matches these tests.
            "entities": [{**e, "name": n} for e, n in zip(ENTITIES, ["Zqtradisi", "Zqnilai", "Zqacara"])],
            "relations": [
                rel(source="Zqtradisi", target="Zqnilai"),
                rel(source="Zqtradisi", target="Zqacara", relation_type="APPLIED_IN", confidence=0.7,
                    quote="dilakukan pada upacara adat"),
                rel(source="Zqtradisi", target="Zqnilai", relation_type="RELATED_TO", quote="tidak ada di teks ini"),
            ],
        }
    )


@db
def test_extraction_stores_only_valid_relations_unverified_with_provenance(conn):
    assert extract_document(conn, "test-graph-doc", fake_generate) == "relations:2"
    rows = conn.execute(
        """SELECT r.relation_type, r.verification_status, r.extracted_by, ref.page, ref.quote
           FROM knowledge.cultural_relationships r JOIN knowledge.source_references ref ON ref.relationship_id = r.id
           WHERE r.source_id = 'test-graph-doc' ORDER BY r.relation_type"""
    ).fetchall()
    assert [(t, s, by, p) for t, s, by, p, _ in rows] == [
        ("APPLIED_IN", "unverified", "ai", 12),
        ("HAS_CULTURAL_VALUE", "unverified", "ai", 12),
    ]
    assert extract_document(conn, "test-graph-doc", lambda *_: pytest.fail("unchanged document must be skipped")) == "skipped"


@db
def test_graph_facts_traverse_from_entity_named_in_question(conn):
    extract_document(conn, "test-graph-doc", fake_generate)
    facts = graph_facts(conn, "Apa saja relasi zqtradisi?")
    assert [(f.relation_type, f.target) for f in facts] == [
        ("HAS_CULTURAL_VALUE", "Zqnilai"),  # strongest first
        ("APPLIED_IN", "Zqacara"),
    ]
    assert facts[0].document_title == "Dokumen Graf Uji" and facts[0].page == 12
