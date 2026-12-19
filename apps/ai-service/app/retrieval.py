"""Hybrid knowledge retrieval (PRD 7.3): vector search + keyword search fused by reciprocal rank,
plus one-hop graph traversal from entities named in the query (app/graph.py).
"""

import logging

import psycopg
from pydantic import BaseModel

from app import gemini, graph
from app.config import get_settings
from app.schemas import ExpressionDraft, Source

log = logging.getLogger(__name__)
_CANDIDATES = 20  # per method, before fusion
_RRF_K = 60
# Postgres' 'indonesian' config stems but has no stopword list; without this, an OR-query on
# "apa itu ..." ranks chunks full of "itu" above chunks that contain the actual term.
_STOPWORDS = frozenset(
    "apa apakah itu ini yang dan atau di ke dari pada dalam untuk dengan adalah ialah bagaimana siapa "
    "mengapa kenapa kapan dimana mana jelaskan tentang saja bisa dapat akan sudah juga tidak ada".split()
)


class Chunk(BaseModel):
    source: Source
    text: str
    entities: list[str] = []  # set for graph facts: the two entities of the relation


def _fact_chunk(f: graph.GraphFact) -> Chunk:
    text = f"Relasi graf pengetahuan: {f.source} {graph.RELATION_LABELS[f.relation_type]} {f.target}."
    if f.quote:
        text += f' Kutipan sumber: "{f.quote}"'
    return Chunk(
        source=Source(document_title=f.document_title, page=f.page, verification_status=f.verification_status),
        text=text,
        entities=[f.source, f.target],
    )


class StoredExpression(BaseModel):
    expression: ExpressionDraft
    source: Source


def to_pgvector(values: list[float]) -> str:
    return "[" + ",".join(map(str, values)) + "]"


_SEARCH_SQL = """
WITH vec AS (
    SELECT c.id, row_number() OVER (ORDER BY e.embedding <=> %(v)s::vector) AS r
    FROM knowledge.embeddings e JOIN knowledge.document_chunks c ON c.id = e.chunk_id
    ORDER BY e.embedding <=> %(v)s::vector
    LIMIT %(n)s
),
-- OR-query so a question's filler words ("apa", "bagaimana") do not block matches.
q AS (
    SELECT to_tsquery('indonesian', replace(plainto_tsquery('indonesian', %(t)s)::text, '&', '|')) AS q
),
kw AS (
    SELECT c.id, row_number() OVER (ORDER BY ts_rank(c.content_tsv, q.q) DESC) AS r
    FROM knowledge.document_chunks c, q
    WHERE c.content_tsv @@ q.q
    ORDER BY ts_rank(c.content_tsv, q.q) DESC
    LIMIT %(n)s
),
fused AS (
    SELECT id, sum(1.0 / (%(k)s + r)) AS score
    FROM (SELECT * FROM vec UNION ALL SELECT * FROM kw) ranked
    GROUP BY id
)
SELECT d.title, c.page, d.verification_status, c.content
FROM fused f
JOIN knowledge.document_chunks c ON c.id = f.id
JOIN knowledge.documents d ON d.id = c.document_id
WHERE d.verification_status <> 'rejected'
ORDER BY f.score DESC
LIMIT %(limit)s
"""


def keywords(text: str) -> str:
    return " ".join(w for w in text.lower().split() if w.strip("?.,!:;") not in _STOPWORDS)


def search(conn: psycopg.Connection, query_vector: list[float], query_text: str, limit: int = 8) -> list[Chunk]:
    rows = conn.execute(
        _SEARCH_SQL,
        {"v": to_pgvector(query_vector), "t": keywords(query_text), "n": _CANDIDATES, "k": _RRF_K, "limit": limit},
    ).fetchall()
    return [
        Chunk(source=Source(document_title=title, page=page, verification_status=status), text=content)
        for title, page, status, content in rows
    ]


def retrieve(query: str, limit: int = 8) -> list[Chunk]:
    url = get_settings().knowledge_database_url.get_secret_value()
    if not url:
        return []  # knowledge base not configured: callers disclose "not found"
    vector = gemini.embed([query], "RETRIEVAL_QUERY")[0]
    try:
        # shortcut: one connection per request; add a psycopg_pool pool if request volume grows.
        with psycopg.connect(url, connect_timeout=5) as conn:
            return search(conn, vector, query, limit) + [_fact_chunk(f) for f in graph.graph_facts(conn, query)]
    except psycopg.OperationalError as exc:
        log.warning("Knowledge DB unavailable: %s", type(exc).__name__)
        raise gemini.AIUnavailable("Knowledge base is unavailable") from exc


_EXPRESSIONS_SQL = """
WITH q AS (
    SELECT to_tsquery('indonesian', replace(plainto_tsquery('indonesian', %(t)s)::text, '&', '|')) AS q
),
e AS (
    SELECT e.*, to_tsvector('indonesian', concat_ws(' ', e.text, e.meaning, e.interpretation, e.usage_context)) AS tsv
    FROM knowledge.cultural_expressions e
    WHERE e.verification_status = 'verified' AND e.expression_type = %(k)s
)
SELECT e.text, coalesce(e.meaning, ''), coalesce(e.interpretation, ''), coalesce(e.usage_context, ''),
       d.title, r.page, d.verification_status
FROM e CROSS JOIN q
JOIN LATERAL (
    SELECT document_id, page FROM knowledge.source_references WHERE expression_id = e.id ORDER BY id LIMIT 1
) r ON true
JOIN knowledge.documents d ON d.id = r.document_id
WHERE d.verification_status <> 'rejected' AND (numnode(q.q) = 0 OR e.tsv @@ q.q)
ORDER BY ts_rank(e.tsv, q.q) DESC, e.id
LIMIT %(n)s
"""


def search_expressions(conn: psycopg.Connection, context: str, kind: str, limit: int = 3) -> list[StoredExpression]:
    """Validator-verified expressions of `kind` matching the context; an unrelated verified one is not returned."""
    rows = conn.execute(_EXPRESSIONS_SQL, {"t": keywords(context), "k": kind, "n": limit}).fetchall()
    return [
        StoredExpression(
            expression=ExpressionDraft(text=text, meaning=meaning, interpretation=interp, usage_context=usage),
            source=Source(document_title=title, page=page, verification_status=status),
        )
        for text, meaning, interp, usage, title, page, status in rows
    ]


def find_expressions(context: str, kind: str, limit: int = 3) -> list[StoredExpression]:
    """Return only expressions stored with verification_status == "verified" (set by app.validate)."""
    url = get_settings().knowledge_database_url.get_secret_value()
    if not url:
        return []
    try:
        with psycopg.connect(url, connect_timeout=5) as conn:
            return search_expressions(conn, context, kind, limit)
    except psycopg.OperationalError as exc:
        log.warning("Knowledge DB unavailable: %s", type(exc).__name__)
        raise gemini.AIUnavailable("Knowledge base is unavailable") from exc


def unique_sources(sources: list[Source]) -> list[Source]:
    return list({(s.document_title, s.page): s for s in sources}.values())
