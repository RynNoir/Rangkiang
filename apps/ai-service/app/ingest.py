"""Ingest data/sources/*.md into the knowledge schema: chunk -> embed -> store.

Usage (from apps/ai-service, with KNOWLEDGE_DATABASE_URL set):
    .venv/bin/python -m app.ingest

Re-running is cheap: a source whose metadata and text are unchanged is skipped (no embedding calls).
verification_status is never imported from files; the database (validators) owns it.
"""

import hashlib
import json
import re
import sys
import time
from collections.abc import Callable
from pathlib import Path

import psycopg
from psycopg.types.json import Jsonb

from app import gemini
from app.config import get_settings
from app.retrieval import to_pgvector

SOURCES_DIR = Path(__file__).resolve().parent.parent / "data" / "sources"
CHUNK_WORDS = 200
OVERLAP_WORDS = 40
_ATTEMPTS = 4
_RETRY_SECONDS = 65
_MARKER = re.compile(r"^\[\[(page|pdf_page): (\d+)\]\]$", re.M)
_DOC_COLUMNS = ("title", "url", "pdf_url", "doi", "publisher", "authors", "year", "license", "source_type", "accessed")
_NOT_METADATA = {"id", "verification_status", "text_included", *_DOC_COLUMNS}


def parse_source(path: Path) -> tuple[dict, str]:
    """Front matter is one `key: <JSON value>` per line between --- lines."""
    _, front, body = path.read_text(encoding="utf-8").split("---\n", 2)
    meta = {k: json.loads(v) for k, v in (line.split(": ", 1) for line in front.strip().splitlines())}
    return meta, body.strip()


def chunk_text(body: str) -> list[dict]:
    """Overlapping word windows that never cross a page marker, so each chunk has exactly one page."""
    parts = _MARKER.split(body)  # [text, kind, n, text, kind, n, text, ...]
    segments = [(None, None, parts[0])] + [(parts[i], int(parts[i + 1]), parts[i + 2]) for i in range(1, len(parts), 3)]
    step = CHUNK_WORDS - OVERLAP_WORDS
    chunks = []
    for kind, number, text in segments:
        words = text.split()
        for start in range(0, len(words), step):
            chunks.append(
                {
                    "content": " ".join(words[start : start + CHUNK_WORDS]),
                    "page": number if kind == "page" else None,
                    "pdf_page": number if kind == "pdf_page" else None,
                }
            )
            if start + CHUNK_WORDS >= len(words):
                break
    return chunks


def ingest_source(
    conn: psycopg.Connection,
    meta: dict,
    body: str,
    embed: Callable[[list[str], str], list[list[float]]] = gemini.embed,
) -> str:
    """Upsert one source. Returns 'skipped', 'metadata' or 'ingested:<chunks>'. The caller owns the transaction."""
    digest = hashlib.sha256((json.dumps(meta, sort_keys=True) + body).encode()).hexdigest()
    row = conn.execute(
        "SELECT metadata->>'content_sha256' FROM knowledge.documents WHERE id = %s", (meta["id"],)
    ).fetchone()
    if row and row[0] == digest:
        return "skipped"

    chunks = chunk_text(body) if meta.get("text_included") else []
    # Embed before touching rows, so an AI failure leaves the stored version intact.
    vectors = embed([f"{meta['title']}\n{c['content']}" for c in chunks], "RETRIEVAL_DOCUMENT") if chunks else []

    extra = {k: v for k, v in meta.items() if k not in _NOT_METADATA} | {"content_sha256": digest}
    cols = ", ".join(_DOC_COLUMNS)
    conn.execute(
        f"""INSERT INTO knowledge.documents (id, {cols}, metadata)
            VALUES (%s, {", ".join(["%s"] * len(_DOC_COLUMNS))}, %s)
            ON CONFLICT (id) DO UPDATE SET {", ".join(f"{c} = EXCLUDED.{c}" for c in _DOC_COLUMNS)},
                metadata = EXCLUDED.metadata, updated_at = now()""",
        [meta["id"], *(meta.get(c) for c in _DOC_COLUMNS), Jsonb(extra)],
    )
    conn.execute("DELETE FROM knowledge.document_chunks WHERE document_id = %s", (meta["id"],))
    if not chunks:
        return "metadata"

    model = get_settings().gemini_embedding_model
    for i, (chunk, vector) in enumerate(zip(chunks, vectors, strict=True)):
        chunk_id = conn.execute(
            """INSERT INTO knowledge.document_chunks (document_id, chunk_index, content, page, pdf_page)
               VALUES (%s, %s, %s, %s, %s) RETURNING id""",
            (meta["id"], i, chunk["content"], chunk["page"], chunk["pdf_page"]),
        ).fetchone()[0]
        conn.execute(
            "INSERT INTO knowledge.embeddings (chunk_id, model, embedding) VALUES (%s, %s, %s::vector)",
            (chunk_id, model, to_pgvector(vector)),
        )
    return f"ingested:{len(chunks)}"


def run_with_retries(conn: psycopg.Connection, label: str, step: Callable[[], str]) -> None:
    """Run one unit of work in its own transaction; on AI errors (free-tier rate limits) wait and retry."""
    for attempt in range(1, _ATTEMPTS + 1):
        try:
            with conn.transaction():  # a failure keeps the units already done
                print(f"{label}: {step()}", flush=True)
            return
        except gemini.AIUnavailable:
            if attempt == _ATTEMPTS:
                raise
            print(f"{label}: AI unavailable, retrying in {_RETRY_SECONDS}s", flush=True)
            time.sleep(_RETRY_SECONDS)


def main() -> int:
    url = get_settings().knowledge_database_url.get_secret_value()
    if not url:
        print("KNOWLEDGE_DATABASE_URL is not set", file=sys.stderr)
        return 1
    with psycopg.connect(url, autocommit=True) as conn:
        for path in sorted(p for p in SOURCES_DIR.glob("*.md") if p.name != "README.md"):
            meta, body = parse_source(path)
            run_with_retries(conn, meta["id"], lambda: ingest_source(conn, meta, body))
    return 0


if __name__ == "__main__":
    sys.exit(main())
