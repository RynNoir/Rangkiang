"""Checks the knowledge schema rules against a real Postgres.

Run with the shared database up (docs/DATABASE.md):
    docker compose -f infra/docker-compose.yml run --rm knowledge-migrate
    KNOWLEDGE_DATABASE_URL=postgresql://pasambahan:pasambahan@127.0.0.1:5432/pasambahan .venv/bin/pytest -q
Skipped when KNOWLEDGE_DATABASE_URL is not set. Every test rolls back, so the database stays clean.
"""

import os

import pytest

psycopg = pytest.importorskip("psycopg")
URL = os.environ.get("KNOWLEDGE_DATABASE_URL")
pytestmark = pytest.mark.skipif(not URL, reason="KNOWLEDGE_DATABASE_URL not set")

DOC = """INSERT INTO knowledge.documents (id, title, url, license, source_type, accessed)
         VALUES ('doc-1', 'Buku Uji', 'https://example.org', 'CC BY-SA', 'book', '2026-12-19')"""


@pytest.fixture
def cur():
    with psycopg.connect(URL) as conn:
        with conn.cursor() as c:
            c.execute(DOC)
            yield c
        conn.rollback()


def entity(cur, name: str) -> int:
    cur.execute(
        "INSERT INTO knowledge.cultural_entities (name, entity_type) VALUES (%s, 'tradition') RETURNING id", (name,)
    )
    return cur.fetchone()[0]


def rejects(cur, sql: str, params=()) -> bool:
    cur.execute("SAVEPOINT s")
    try:
        cur.execute(sql, params)
    except psycopg.errors.IntegrityError:
        cur.execute("ROLLBACK TO SAVEPOINT s")
        return True
    cur.execute("RELEASE SAVEPOINT s")
    return False


def vec(values: dict[int, float]) -> str:
    return "[" + ",".join(str(values.get(j, 0)) for j in range(768)) + "]"


def test_all_tables_exist(cur):
    cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema = 'knowledge'")
    assert {r[0] for r in cur.fetchall()} == {
        "documents", "document_chunks", "embeddings", "cultural_entities", "cultural_relationships",
        "cultural_expressions", "source_references", "validation_records",
    }


def test_verified_requires_validation_record(cur):
    assert rejects(cur, "UPDATE knowledge.documents SET verification_status = 'verified' WHERE id = 'doc-1'")
    cur.execute(
        """INSERT INTO knowledge.validation_records (target_type, target_id, validator_name, validator_role, decision)
           VALUES ('document', 'doc-1', 'Validator Uji', 'praktisi budaya', 'verified') RETURNING id"""
    )
    vid = cur.fetchone()[0]
    assert not rejects(
        cur, "UPDATE knowledge.documents SET verification_status = 'verified', validation_id = %s WHERE id = 'doc-1'", (vid,)
    )


def test_ai_generated_expression_can_never_be_verified(cur):
    cur.execute(
        """INSERT INTO knowledge.validation_records (target_type, target_id, validator_name, validator_role, decision)
           VALUES ('expression', 'x', 'Validator Uji', 'guru senior', 'verified') RETURNING id"""
    )
    vid = cur.fetchone()[0]
    assert rejects(
        cur,
        """INSERT INTO knowledge.cultural_expressions (expression_type, text, origin, verification_status, validation_id)
           VALUES ('petatah_petitih', 'teks', 'ai_generated', 'verified', %s)""",
        (vid,),
    )


def test_relationship_requires_source_and_valid_confidence(cur):
    a, b = entity(cur, "Zq Uji Satu"), entity(cur, "Zq Uji Dua")
    sql = """INSERT INTO knowledge.cultural_relationships
             (source_entity_id, target_entity_id, relation_type, source_id, confidence, extracted_by)
             VALUES (%s, %s, %s, %s, %s, 'ai')"""
    assert rejects(cur, sql, (a, b, "HAS_CULTURAL_VALUE", None, 0.8))
    assert rejects(cur, sql, (a, b, "HAS_CULTURAL_VALUE", "doc-1", 1.5))
    assert rejects(cur, sql, (a, b, "MADE_UP_RELATION", "doc-1", 0.8))
    assert rejects(cur, sql, (a, a, "RELATED_TO", "doc-1", 0.8))
    assert not rejects(cur, sql, (a, b, "HAS_CULTURAL_VALUE", "doc-1", 0.8))
    cur.execute("SELECT verification_status FROM knowledge.cultural_relationships")
    assert cur.fetchone()[0] == "unverified"  # AI-extracted relations start unverified


def test_source_reference_targets_exactly_one_item(cur):
    a = entity(cur, "Zq Uji Tiga")
    cur.execute(
        """INSERT INTO knowledge.cultural_expressions (expression_type, text, origin)
           VALUES ('pasambahan', 'teks', 'traditional') RETURNING id"""
    )
    expr = cur.fetchone()[0]
    sql = "INSERT INTO knowledge.source_references (document_id, entity_id, expression_id, page) VALUES ('doc-1', %s, %s, 12)"
    assert rejects(cur, sql, (None, None))
    assert rejects(cur, sql, (a, expr))
    assert not rejects(cur, sql, (a, None))


def test_vector_and_keyword_search(cur):
    for i, text in enumerate(["Makan bajamba adalah tradisi makan bersama", "Tari pasambahan menyambut tamu"]):
        cur.execute(
            "INSERT INTO knowledge.document_chunks (document_id, chunk_index, content) VALUES ('doc-1', %s, %s) RETURNING id",
            (i, text),
        )
        chunk_id = cur.fetchone()[0]
        cur.execute(
            "INSERT INTO knowledge.embeddings (chunk_id, model, embedding) VALUES (%s, 'test', %s)", (chunk_id, vec({i: 1}))
        )

    cur.execute(
        """SELECT c.content FROM knowledge.embeddings e JOIN knowledge.document_chunks c ON c.id = e.chunk_id
           WHERE c.document_id = 'doc-1'
           ORDER BY e.embedding <=> %s::vector LIMIT 1""",
        (vec({0: 0.1, 1: 0.9}),),
    )
    assert cur.fetchone()[0].startswith("Tari pasambahan")

    cur.execute(
        "SELECT content FROM knowledge.document_chunks"
        " WHERE document_id = 'doc-1' AND content_tsv @@ plainto_tsquery('indonesian', 'tradisi makan')"
    )
    assert [r[0] for r in cur.fetchall()] == ["Makan bajamba adalah tradisi makan bersama"]


def test_embedding_dimension_is_enforced(cur):
    with pytest.raises(psycopg.errors.DataException):
        cur.execute("SELECT '[1,2,3]'::vector(768)")
