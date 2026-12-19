"""Knowledge retrieval seam. Hybrid retrieval (pgvector + keyword + graph traversal) plugs in here."""

from pydantic import BaseModel

from app.schemas import ExpressionDraft, Source


class Chunk(BaseModel):
    source: Source
    text: str


class StoredExpression(BaseModel):
    expression: ExpressionDraft
    source: Source


def retrieve(query: str, limit: int = 8) -> list[Chunk]:
    # shortcut: knowledge schema and ingestion are not built yet, so nothing is retrieved
    # and callers disclose "not found"; replace with pgvector + graph retrieval.
    return []


def find_expressions(context: str, kind: str, limit: int = 3) -> list[StoredExpression]:
    """Return only expressions stored with verification_status == "verified"."""
    # shortcut: knowledge.cultural_expressions is not built yet; replace with a DB query.
    return []


def unique_sources(sources: list[Source]) -> list[Source]:
    return list({(s.document_title, s.page): s for s in sources}.values())
