"""Cultural knowledge graph (PRD 7.1 steps 6-8, 7.2): extract entities/relations from chunks, then traverse.

Gemini proposes relations; code decides what is stored. A relation is kept only if its quote appears
verbatim in the cited chunk, both ends are extracted entities, and the type is allowed. Everything is
stored extracted_by='ai' and verification_status='unverified' (PRD 7.2: never store AI relations as fact).

Usage (from apps/ai-service, with KNOWLEDGE_DATABASE_URL set, after `python -m app.ingest`):
    .venv/bin/python -m app.graph
"""

import re
import sys
from collections.abc import Callable
from typing import Literal

import psycopg
from psycopg.types.json import Jsonb
from pydantic import BaseModel

from app import gemini
from app.config import get_settings

BATCH_CHUNKS = 6
EntityType = Literal["tradition", "art", "expression", "value", "custom", "learning_material", "place", "other"]
# VALIDATED_BY is deliberately absent: only a human validator may create that relation.
AiRelationType = Literal["HAS_CULTURAL_VALUE", "RELATED_TO", "HAS_MEANING", "SUPPORTED_BY", "APPLIED_IN", "CAN_BE_TAUGHT_THROUGH"]

RELATION_LABELS = {
    "HAS_CULTURAL_VALUE": "memiliki nilai budaya",
    "RELATED_TO": "berkaitan dengan",
    "HAS_MEANING": "bermakna",
    "SUPPORTED_BY": "didukung oleh",
    "APPLIED_IN": "diterapkan dalam",
    "CAN_BE_TAUGHT_THROUGH": "dapat diajarkan melalui",
    "VALIDATED_BY": "divalidasi oleh",
}


class ExtractedEntity(BaseModel):
    name: str
    entity_type: EntityType
    description: str


class ExtractedRelation(BaseModel):
    source: str
    target: str
    relation_type: AiRelationType
    confidence: float
    chunk: int
    quote: str


class ExtractionDraft(BaseModel):
    entities: list[ExtractedEntity]
    relations: list[ExtractedRelation]


class ChunkRow(BaseModel):
    content: str
    page: int | None
    pdf_page: int | None


class GraphFact(BaseModel):
    source: str
    relation_type: str
    target: str
    document_title: str
    page: int | None
    quote: str | None
    verification_status: Literal["verified", "unverified"]


def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[\"'“”‘’]", "", text)).strip().lower()


def _name(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def valid_relations(draft: ExtractionDraft, chunks: list[ChunkRow]) -> list[tuple[ExtractedRelation, ExtractedEntity, ExtractedEntity]]:
    """Deterministic gate between what the LLM claims and what the graph stores."""
    entities = {_norm(e.name): e for e in draft.entities if len(_name(e.name)) >= 3}
    kept = []
    seen = set()
    for r in draft.relations:
        src, tgt = entities.get(_norm(r.source)), entities.get(_norm(r.target))
        quote = _norm(r.quote)
        if (
            src is None
            or tgt is None
            or src is tgt
            or not 0 <= r.confidence <= 1
            or not 1 <= r.chunk <= len(chunks)
            or len(quote.split()) < 3
            or quote not in _norm(chunks[r.chunk - 1].content)
        ):
            continue
        key = (_norm(src.name), _norm(tgt.name), r.relation_type)
        if key not in seen:
            seen.add(key)
            kept.append((r, src, tgt))
    return kept


def _prompt(title: str, chunks: list[ChunkRow]) -> str:
    numbered = "\n\n".join(f"[{i}] {c.content}" for i, c in enumerate(chunks, 1))
    return f"""Ekstrak entitas budaya Minangkabau dan relasi antar-entitas yang DINYATAKAN EKSPLISIT dalam teks bernomor dari dokumen "{title}".
Jangan menambah pengetahuan dari luar teks. Lebih baik sedikit relasi yang pasti daripada banyak yang ragu.

entity_type: tradition (tradisi/upacara), art (seni/tari), expression (petatah-petitih/ungkapan), value (nilai budaya),
custom (adat/aturan adat), learning_material (materi/kegiatan pembelajaran), place (nagari/daerah), other.

relation_type:
- HAS_CULTURAL_VALUE: tradisi/seni/ungkapan -> nilai budaya yang dikandungnya
- HAS_MEANING: ungkapan -> maknanya
- APPLIED_IN: tradisi/ungkapan/seni -> acara atau konteks tempat ia dilakukan
- CAN_BE_TAUGHT_THROUGH: nilai/materi -> kegiatan pembelajaran
- SUPPORTED_BY: entitas -> tokoh/lembaga yang mendukungnya menurut teks
- RELATED_TO: keterkaitan lain yang dinyatakan teks

Setiap relasi wajib: source dan target persis sama dengan salah satu nama di entities; chunk = nomor teks sumbernya;
quote = kutipan PERSIS 5-30 kata yang disalin kata per kata dari teks bernomor itu dan menyatakan relasi tersebut;
confidence 0-1 = seberapa jelas teks menyatakan relasi.

Teks:
{numbered}"""


def extract_document(
    conn: psycopg.Connection,
    document_id: str,
    generate: Callable[[str, type[ExtractionDraft]], ExtractionDraft] = gemini.generate_json,
) -> str:
    """(Re)build the AI-extracted graph for one document. Returns 'skipped' or 'relations:<n>'. Caller owns the transaction."""
    title, content_sha, graph_sha = conn.execute(
        "SELECT title, metadata->>'content_sha256', metadata->>'graph_sha256' FROM knowledge.documents WHERE id = %s",
        (document_id,),
    ).fetchone()
    if content_sha is not None and content_sha == graph_sha:
        return "skipped"

    rows = conn.execute(
        "SELECT content, page, pdf_page FROM knowledge.document_chunks WHERE document_id = %s ORDER BY chunk_index",
        (document_id,),
    ).fetchall()
    chunks = [ChunkRow(content=c, page=p, pdf_page=pp) for c, p, pp in rows]

    # Extract everything first, so an AI failure halfway leaves the stored graph untouched.
    batches = []
    for start in range(0, len(chunks), BATCH_CHUNKS):
        batch = chunks[start : start + BATCH_CHUNKS]
        batches.append((batch, valid_relations(generate(_prompt(title, batch), ExtractionDraft), batch)))

    conn.execute("DELETE FROM knowledge.cultural_relationships WHERE source_id = %s AND extracted_by = 'ai'", (document_id,))
    stored = 0
    for batch, relations in batches:
        for rel, src, tgt in relations:
            ids = [_upsert_entity(conn, e) for e in (src, tgt)]
            row = conn.execute(
                """INSERT INTO knowledge.cultural_relationships
                   (source_entity_id, target_entity_id, relation_type, source_id, confidence, extracted_by)
                   VALUES (%s, %s, %s, %s, %s, 'ai')
                   ON CONFLICT (source_entity_id, target_entity_id, relation_type, source_id) DO NOTHING
                   RETURNING id""",
                (*ids, rel.relation_type, document_id, round(rel.confidence, 2)),
            ).fetchone()
            if row is None:
                continue  # same relation already stored from another batch of this document
            chunk = batch[rel.chunk - 1]
            conn.execute(
                """INSERT INTO knowledge.source_references (document_id, page, pdf_page, quote, relationship_id)
                   VALUES (%s, %s, %s, %s, %s)""",
                (document_id, chunk.page, chunk.pdf_page, rel.quote.strip(), row[0]),
            )
            stored += 1
    conn.execute(
        "UPDATE knowledge.documents SET metadata = metadata || %s WHERE id = %s",
        (Jsonb({"graph_sha256": content_sha}), document_id),
    )
    return f"relations:{stored}"


def _upsert_entity(conn: psycopg.Connection, e: ExtractedEntity) -> int:
    return conn.execute(
        """INSERT INTO knowledge.cultural_entities (name, entity_type, description)
           VALUES (%s, %s, %s)
           ON CONFLICT (lower(name), entity_type)
           DO UPDATE SET description = COALESCE(knowledge.cultural_entities.description, EXCLUDED.description)
           RETURNING id""",
        (_name(e.name), e.entity_type, e.description or None),
    ).fetchone()[0]


_FACTS_SQL = """
WITH seeds AS (
    SELECT id FROM knowledge.cultural_entities
    WHERE length(name) >= 4 AND %(t)s ILIKE '%%' || name || '%%'
)
SELECT DISTINCT ON (r.id) s.name, r.relation_type, t.name, d.title, ref.page, ref.quote, r.verification_status, r.confidence
FROM knowledge.cultural_relationships r
JOIN seeds ON seeds.id IN (r.source_entity_id, r.target_entity_id)
JOIN knowledge.cultural_entities s ON s.id = r.source_entity_id
JOIN knowledge.cultural_entities t ON t.id = r.target_entity_id
JOIN knowledge.documents d ON d.id = r.source_id
LEFT JOIN knowledge.source_references ref ON ref.relationship_id = r.id
WHERE r.verification_status <> 'rejected' AND d.verification_status <> 'rejected'
ORDER BY r.id
"""


def graph_facts(conn: psycopg.Connection, text: str, limit: int = 6) -> list[GraphFact]:
    """One-hop traversal from entities named in `text`, strongest relations first."""
    # shortcut: 1 hop only; extend to a recursive CTE if answers need second-degree relations.
    rows = conn.execute(_FACTS_SQL, {"t": text}).fetchall()
    rows.sort(key=lambda r: r[7], reverse=True)
    return [
        GraphFact(source=s, relation_type=rt, target=t, document_title=title, page=page, quote=quote, verification_status=vs)
        for s, rt, t, title, page, quote, vs, _ in rows[:limit]
    ]


def main() -> int:
    from app.ingest import run_with_retries  # local import: ingest imports retrieval, which imports this module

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
        n_rel, n_ent = conn.execute(
            "SELECT (SELECT count(*) FROM knowledge.cultural_relationships), (SELECT count(*) FROM knowledge.cultural_entities)"
        ).fetchone()
        print(f"graph: {n_ent} entities, {n_rel} relationships (all unverified)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
