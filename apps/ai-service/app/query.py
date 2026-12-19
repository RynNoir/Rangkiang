"""Knowledge Assistant: answers only from retrieved context, cites only retrieved sources (PRD 6.1)."""

from app import gemini, retrieval
from app.schemas import QueryData, QueryDraft, QueryRequest

NOT_FOUND = (
    "Informasi tersebut belum ditemukan di knowledge base Pasambahan AI. "
    "Coba gunakan istilah lain atau tambahkan sumber yang relevan."
)


def answer_question(req: QueryRequest, chunks: list[retrieval.Chunk] | None = None) -> QueryData:
    """`chunks` lets the evaluator reuse one retrieval for both scoring and answering."""
    if chunks is None:
        chunks = retrieval.retrieve(req.question)
    if not chunks:
        # No evidence: do not let the LLM answer from its own memory.
        return QueryData(answer=NOT_FOUND, sources=[], related_entities=[], confidence_label="not_found")

    context = "\n\n".join(
        f"[{i}] {c.source.document_title} (hal. {c.source.page or '-'})\n{c.text}" for i, c in enumerate(chunks, 1)
    )
    prompt = f"""Jawab pertanyaan guru tentang Budaya Alam Minangkabau dalam bahasa Indonesia HANYA berdasarkan konteks bernomor di bawah.
- used_sources: nomor konteks yang benar-benar Anda pakai.
- Jika konteks tidak cukup, set sufficient=false dan katakan informasinya tidak ditemukan. Jangan menambah pengetahuan dari luar konteks.
- related_entities: nama tradisi, nilai, atau konsep budaya yang disebut di konteks.

Konteks:
{context}

Pertanyaan: {req.question}"""
    out = gemini.generate_json(prompt, QueryDraft)

    # Provenance is decided by code: only indices that exist map to sources.
    used = retrieval.unique_sources([chunks[i - 1].source for i in out.used_sources if 1 <= i <= len(chunks)])
    supported = out.sufficient and bool(used)
    # Entities from the knowledge graph come first: they are stored relations, not model output.
    related: dict[str, str] = {}
    for name in [e for c in chunks for e in c.entities] + out.related_entities:
        related.setdefault(name.lower(), name)
    return QueryData(
        answer=out.answer or NOT_FOUND,
        sources=used if supported else [],
        related_entities=list(related.values()),
        confidence_label="source_supported" if supported else "not_found",
    )
