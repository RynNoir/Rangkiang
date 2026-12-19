"""Expression catalogue, validator decisions and verified-mode lookup.

The gate is pure; the rest needs the dev Postgres (skipped without KNOWLEDGE_DATABASE_URL). Test rows use
"Zq" words so real catalogue data never matches, and every database test rolls back.
"""

import os

import pytest

from app.catalog import CatalogDraft, extract_document, valid_expressions
from app.graph import ChunkRow

PETATAH = "Zqbulek aia dek pambuluah, zqbulek kato dek mufakat"
CHUNK = ChunkRow(
    content=f"Pepatah adat berbunyi “{PETATAH}”. Artinya keputusan diambil lewat musyawarah zqmufakat di nagari.",
    page=7,
    pdf_page=None,
)


def expr(**kw) -> dict:
    base = {
        "chunk": 1,
        "text": PETATAH,
        "expression_type": "petatah_petitih",
        "meaning": "Keputusan diambil lewat musyawarah",
        "interpretation": "",
        "usage_context": "rapat nagari",
    }
    return base | kw


def gate(*items: dict) -> list:
    return valid_expressions(CatalogDraft.model_validate({"expressions": list(items)}), [CHUNK])


def test_expression_copied_verbatim_is_kept():
    kept = gate(expr(text="“ZQBULEK aia dek  pambuluah, zqbulek kato dek mufakat”"))  # quotes, case, spacing tolerated
    assert [e.text for e in kept] == ["“ZQBULEK aia dek  pambuluah, zqbulek kato dek mufakat”"]


@pytest.mark.parametrize(
    "bad",
    [
        {"text": "Zqbulek air karena pembuluh, zqbulek kata karena mufakat"},  # paraphrase / translation
        {"text": "zqbulek kato"},  # too short
        {"chunk": 2},  # chunk does not exist
    ],
)
def test_unsupported_expressions_are_dropped(bad):
    assert gate(expr(**bad)) == []


def test_duplicate_expressions_collapse():
    assert len(gate(expr(), expr(meaning="lain"))) == 1


# ---------- database ----------

psycopg = pytest.importorskip("psycopg")
URL = os.environ.get("KNOWLEDGE_DATABASE_URL")
db = pytest.mark.skipif(not URL, reason="KNOWLEDGE_DATABASE_URL not set")


@pytest.fixture
def conn():
    with psycopg.connect(URL) as c:
        c.execute(
            """INSERT INTO knowledge.documents (id, title, url, license, source_type, accessed, metadata)
               VALUES ('test-catalog-doc', 'Dokumen Katalog Uji', 'https://example.org', 'CC BY', 'other', '2026-12-19',
                       '{"content_sha256": "abc"}')"""
        )
        c.execute(
            "INSERT INTO knowledge.document_chunks (document_id, chunk_index, content, page) VALUES ('test-catalog-doc', 0, %s, 7)",
            (CHUNK.content,),
        )
        yield c
        c.rollback()


def fake_generate(prompt, schema):
    return CatalogDraft.model_validate({"expressions": [expr(), expr(text="Zqbulek air karena pembuluh, kata karena mufakat")]})


def _expression_id(conn) -> int:
    return conn.execute(
        """SELECT e.id FROM knowledge.cultural_expressions e
           JOIN knowledge.source_references r ON r.expression_id = e.id WHERE r.document_id = 'test-catalog-doc'"""
    ).fetchone()[0]


@db
def test_extraction_stores_verbatim_expressions_unverified_with_page(conn):
    assert extract_document(conn, "test-catalog-doc", fake_generate) == "expressions:1"
    row = conn.execute(
        """SELECT e.text, e.origin, e.verification_status, e.validation_id, r.page, r.quote
           FROM knowledge.cultural_expressions e JOIN knowledge.source_references r ON r.expression_id = e.id
           WHERE r.document_id = 'test-catalog-doc'"""
    ).fetchall()
    assert row == [(PETATAH, "traditional", "unverified", None, 7, PETATAH)]
    assert extract_document(conn, "test-catalog-doc", lambda *_: pytest.fail("unchanged document must be skipped")) == "skipped"


@db
def test_verified_mode_serves_only_validator_approved_expressions(conn):
    from app.retrieval import search_expressions
    from app.validate import record_decision

    extract_document(conn, "test-catalog-doc", fake_generate)
    assert search_expressions(conn, "makna zqbulek", "petatah_petitih") == []  # unverified is never served

    record_decision(conn, _expression_id(conn), "verified", "Zq Validator", "guru senior BAM", "cocok dengan sumber")
    found = search_expressions(conn, "makna zqbulek", "petatah_petitih")
    assert [(f.expression.text, f.source.document_title, f.source.page) for f in found] == [(PETATAH, "Dokumen Katalog Uji", 7)]
    assert search_expressions(conn, "zqtidakadahubungannya", "petatah_petitih") == []  # unrelated context
    assert search_expressions(conn, "makna zqbulek", "pasambahan") == []  # other type


@db
def test_rejected_expression_is_not_served_and_validation_is_recorded(conn):
    from app.retrieval import search_expressions
    from app.validate import record_decision

    extract_document(conn, "test-catalog-doc", fake_generate)
    eid = _expression_id(conn)
    vid = record_decision(conn, eid, "rejected", "Zq Validator", "praktisi budaya", "bukan ungkapan adat")
    assert conn.execute(
        "SELECT target_type, target_id, decision FROM knowledge.validation_records WHERE id = %s", (vid,)
    ).fetchone() == ("expression", str(eid), "rejected")
    assert search_expressions(conn, "makna zqbulek", "petatah_petitih") == []


@db
def test_reextraction_keeps_validated_rows(conn):
    from app.validate import record_decision

    extract_document(conn, "test-catalog-doc", fake_generate)
    eid = _expression_id(conn)
    record_decision(conn, eid, "verified", "Zq Validator", "akademisi")
    conn.execute("""UPDATE knowledge.documents SET metadata = '{"content_sha256": "changed"}' WHERE id = 'test-catalog-doc'""")
    assert extract_document(conn, "test-catalog-doc", fake_generate) == "expressions:0"  # already linked, kept as is
    assert _expression_id(conn) == eid
    assert conn.execute("SELECT verification_status FROM knowledge.cultural_expressions WHERE id = %s", (eid,)).fetchone() == ("verified",)


@db
def test_ai_generated_expression_cannot_be_verified(conn):
    from app.validate import record_decision

    eid = conn.execute(
        """INSERT INTO knowledge.cultural_expressions (expression_type, text, origin)
           VALUES ('petatah_petitih', 'Zq ungkapan buatan AI', 'ai_generated') RETURNING id"""
    ).fetchone()[0]
    with pytest.raises(psycopg.errors.CheckViolation):
        record_decision(conn, eid, "verified", "Zq Validator", "guru")


@db
def test_decision_on_missing_expression_is_refused(conn):
    from app.validate import record_decision

    with pytest.raises(LookupError):
        record_decision(conn, -1, "verified", "Zq Validator", "guru")
