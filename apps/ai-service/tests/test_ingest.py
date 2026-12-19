"""Chunking (pure) and ingestion + hybrid search (against the dev Postgres; skipped without it)."""

import os

import pytest

from app.ingest import CHUNK_WORDS, OVERLAP_WORDS, SOURCES_DIR, chunk_text, ingest_source, parse_source
from app.retrieval import keywords, search


def words(prefix: str, n: int) -> str:
    return " ".join(f"{prefix}{i}" for i in range(n))


def test_chunks_never_cross_pages_and_overlap():
    body = f"{words('intro', 10)}\n[[page: 5]]\n{words('p', 450)}\n[[pdf_page: 2]]\n{words('q', 10)}"
    chunks = chunk_text(body)
    assert chunks[0] == {"content": words("intro", 10), "page": None, "pdf_page": None}
    page5 = [c for c in chunks if c["page"] == 5]
    assert all(c["content"].startswith("p") and "q" not in c["content"] for c in page5)
    first, second = page5[0]["content"].split(), page5[1]["content"].split()
    assert len(first) == CHUNK_WORDS
    assert second[0] == first[CHUNK_WORDS - OVERLAP_WORDS]  # overlapping window
    assert page5[-1]["content"].split()[-1] == "p449"  # nothing dropped at the end
    assert chunks[-1] == {"content": words("q", 10), "page": None, "pdf_page": 2}


def test_chunking_real_sources_has_no_empty_chunks():
    for path in SOURCES_DIR.glob("*.md"):
        if path.name == "README.md":
            continue
        meta, body = parse_source(path)
        if meta["text_included"]:
            assert all(c["content"].strip() for c in chunk_text(body)), path.name


def test_keywords_drop_question_filler():
    assert keywords("Apa itu Makan Bajamba?") == "makan bajamba?"


# ---------- database ----------

psycopg = pytest.importorskip("psycopg")
URL = os.environ.get("KNOWLEDGE_DATABASE_URL")
db = pytest.mark.skipif(not URL, reason="KNOWLEDGE_DATABASE_URL not set")

META = {
    "id": "test-doc-qx",
    "title": "Dokumen Uji",
    "url": "https://example.org/uji",
    "publisher": "Uji",
    "authors": "Uji",
    "accessed": "2026-12-19",
    "license": "CC BY-SA 4.0",
    "source_type": "other",
    "verification_status": "verified",  # must be ignored: only validators can verify
    "text_included": True,
}
BODY = "[[page: 7]]\nqxbajamba adalah tradisi makan bersama yang unik"


def fake_embed(texts, task_type):
    return [[1.0] + [0.0] * 767 for _ in texts]


@pytest.fixture
def conn():
    with psycopg.connect(URL) as c:
        yield c
        c.rollback()


@db
def test_ingest_is_idempotent_and_never_imports_verified(conn):
    assert ingest_source(conn, META, BODY, fake_embed) == "ingested:1"
    assert ingest_source(conn, META, BODY, lambda *_: pytest.fail("unchanged source must not be re-embedded")) == "skipped"
    status, page = conn.execute(
        """SELECT d.verification_status, c.page FROM knowledge.documents d
           JOIN knowledge.document_chunks c ON c.document_id = d.id WHERE d.id = %s""",
        (META["id"],),
    ).fetchone()
    assert (status, page) == ("unverified", 7)


@db
def test_changed_source_replaces_chunks(conn):
    ingest_source(conn, META, BODY, fake_embed)
    assert ingest_source(conn, META, BODY + " tambahan", fake_embed) == "ingested:1"
    (n,) = conn.execute("SELECT count(*) FROM knowledge.document_chunks WHERE document_id = %s", (META["id"],)).fetchone()
    assert n == 1


@db
def test_metadata_only_source_has_no_chunks(conn):
    assert ingest_source(conn, {**META, "text_included": False}, "", fake_embed) == "metadata"


@db
def test_hybrid_search_finds_ingested_chunk_with_page(conn):
    ingest_source(conn, META, BODY, fake_embed)
    hits = search(conn, [1.0] + [0.0] * 767, "apa itu qxbajamba", limit=3)
    assert hits[0].source.document_title == "Dokumen Uji"
    assert hits[0].source.page == 7
    assert hits[0].source.verification_status == "unverified"
