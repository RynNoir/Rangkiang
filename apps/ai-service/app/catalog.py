"""Expression catalogue (PRD Feature C, Mode 1): traditional expressions quoted in the sources.

Gemini proposes petatah-petitih, pantun and pasambahan lines found in each chunk; code keeps one only if its
text appears verbatim in that chunk. Rows are stored origin='traditional', verification_status='unverified'
with the page they were quoted on. Only a real validator can make one 'verified' (python -m app.validate),
and verified mode serves verified rows only (retrieval.find_expressions).

Usage (from apps/ai-service, with KNOWLEDGE_DATABASE_URL set, after `python -m app.ingest`):
    .venv/bin/python -m app.catalog
"""

import sys
from collections.abc import Callable
from typing import Literal

import psycopg
from psycopg.types.json import Jsonb
from pydantic import BaseModel

from app import gemini
from app.config import get_settings
from app.graph import BATCH_CHUNKS, ChunkRow, _name, _norm

MIN_WORDS, MAX_WORDS = 3, 60


class ExtractedExpression(BaseModel):
    chunk: int
    text: str
    expression_type: Literal["petatah_petitih", "pantun", "pasambahan"]
    meaning: str
    interpretation: str
    usage_context: str


class CatalogDraft(BaseModel):
    expressions: list[ExtractedExpression]


def valid_expressions(draft: CatalogDraft, chunks: list[ChunkRow]) -> list[ExtractedExpression]:
    """Deterministic gate: keep only expressions copied word for word from the cited chunk."""
    kept, seen = [], set()
    for e in draft.expressions:
        text = _norm(e.text)
        if (
            not 1 <= e.chunk <= len(chunks)
            or not MIN_WORDS <= len(text.split()) <= MAX_WORDS
            or text not in _norm(chunks[e.chunk - 1].content)
        ):
            continue
        if (e.expression_type, text) not in seen:
            seen.add((e.expression_type, text))
            kept.append(e)
    return kept


def _prompt(title: str, chunks: list[ChunkRow]) -> str:
    numbered = "\n\n".join(f"[{i}] {c.content}" for i, c in enumerate(chunks, 1))
    return f"""Temukan ungkapan tradisional Minangkabau yang DIKUTIP dalam teks bernomor dari dokumen "{title}":
petatah-petitih/pepatah (petatah_petitih), pantun adat (pantun), atau baris pidato pasambahan (pasambahan).
Jangan memasukkan kalimat penjelasan penulis, terjemahan, atau ungkapan dari luar teks. Lebih baik sedikit tetapi pasti.

Untuk tiap ungkapan:
- chunk: nomor teks tempat ungkapan itu tertulis;
- text: ungkapan disalin PERSIS kata per kata dari teks itu (boleh beberapa baris, tanpa nomor/poin);
- meaning: arti dalam bahasa Indonesia sebagaimana dijelaskan teks; kosongkan bila teks tidak menjelaskannya;
- interpretation: makna budaya menurut teks; kosongkan bila tidak ada;
- usage_context: kapan/di mana dipakai menurut teks; kosongkan bila tidak ada.

Teks:
{numbered}"""


def extract_document(
    conn: psycopg.Connection,
    document_id: str,
    generate: Callable[[str, type[CatalogDraft]], CatalogDraft] = gemini.generate_json,
) -> str:
    """(Re)build the catalogue rows quoted from one document. Returns 'skipped' or 'expressions:<n>'.
    Rows a validator has decided on are never deleted. Caller owns the transaction."""
    title, content_sha, catalog_sha = conn.execute(
        "SELECT title, metadata->>'content_sha256', metadata->>'catalog_sha256' FROM knowledge.documents WHERE id = %s",
        (document_id,),
    ).fetchone()
    if content_sha is not None and content_sha == catalog_sha:
        return "skipped"

    rows = conn.execute(
        "SELECT content, page, pdf_page FROM knowledge.document_chunks WHERE document_id = %s ORDER BY chunk_index",
        (document_id,),
    ).fetchall()
    chunks = [ChunkRow(content=c, page=p, pdf_page=pp) for c, p, pp in rows]

    # Extract everything first, so an AI failure halfway leaves the stored catalogue untouched.
    batches = []
    for start in range(0, len(chunks), BATCH_CHUNKS):
        batch = chunks[start : start + BATCH_CHUNKS]
        batches.append((batch, valid_expressions(generate(_prompt(title, batch), CatalogDraft), batch)))

    conn.execute(
        """DELETE FROM knowledge.source_references r USING knowledge.cultural_expressions e
           WHERE r.expression_id = e.id AND r.document_id = %s AND e.validation_id IS NULL""",
        (document_id,),
    )
    conn.execute(
        """DELETE FROM knowledge.cultural_expressions e
           WHERE e.validation_id IS NULL AND e.origin = 'traditional'
             AND NOT EXISTS (SELECT 1 FROM knowledge.source_references r WHERE r.expression_id = e.id)"""
    )
    stored = 0
    for batch, expressions in batches:
        for e in expressions:
            chunk = batch[e.chunk - 1]
            expression_id = _upsert_expression(conn, e)
            exists = conn.execute(
                "SELECT 1 FROM knowledge.source_references WHERE expression_id = %s AND document_id = %s",
                (expression_id, document_id),
            ).fetchone()
            if exists:
                continue  # already quoted from this document (another batch, or a validated row kept above)
            conn.execute(
                """INSERT INTO knowledge.source_references (document_id, page, pdf_page, quote, expression_id)
                   VALUES (%s, %s, %s, %s, %s)""",
                (document_id, chunk.page, chunk.pdf_page, _name(e.text), expression_id),
            )
            stored += 1
    conn.execute(
        "UPDATE knowledge.documents SET metadata = metadata || %s WHERE id = %s",
        (Jsonb({"catalog_sha256": content_sha}), document_id),
    )
    return f"expressions:{stored}"


def _upsert_expression(conn: psycopg.Connection, e: ExtractedExpression) -> int:
    text = _name(e.text)
    row = conn.execute(
        """SELECT id FROM knowledge.cultural_expressions
           WHERE expression_type = %s AND origin = 'traditional' AND lower(text) = lower(%s)""",
        (e.expression_type, text),
    ).fetchone()
    if row:
        return row[0]
    return conn.execute(
        """INSERT INTO knowledge.cultural_expressions (expression_type, text, meaning, interpretation, usage_context, origin)
           VALUES (%s, %s, %s, %s, %s, 'traditional') RETURNING id""",
        (e.expression_type, text, e.meaning.strip() or None, e.interpretation.strip() or None, e.usage_context.strip() or None),
    ).fetchone()[0]


def main() -> int:
    from app.ingest import run_with_retries  # local import, as in app.graph

    url = get_settings().knowledge_database_url.get_secret_value()
    if not url:
        print("KNOWLEDGE_DATABASE_URL is not set", file=sys.stderr)
        return 1
    with psycopg.connect(url, autocommit=True) as conn:
        doc_ids = [r[0] for r in conn.execute(
            "SELECT DISTINCT document_id FROM knowledge.document_chunks ORDER BY document_id"
        ).fetchall()]
        for doc_id in doc_ids:
            run_with_retries(conn, doc_id, lambda: extract_document(conn, doc_id))
        counts = conn.execute(
            "SELECT verification_status, count(*) FROM knowledge.cultural_expressions GROUP BY 1 ORDER BY 1"
        ).fetchall()
        print("catalogue:", ", ".join(f"{n} {s}" for s, n in counts) or "empty")
    return 0


if __name__ == "__main__":
    sys.exit(main())
