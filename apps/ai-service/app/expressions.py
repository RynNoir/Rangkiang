"""Petatah-Petitih & Pasambahan generator (PRD 6.3, 6.4).

Creative mode first retrieves references from the knowledge base (journals, team-provided pasambahan
scripts) and gives them to Gemini as models of structure and diction. An expression only counts as
"found in a source" when code confirms it appears verbatim in the cited reference; everything else is
labelled AI-generated.
"""

import json
import re

from app import gemini, retrieval
from app.schemas import (
    Expression,
    ExpressionData,
    ExpressionRequest,
    PasambahanDraft,
    PasambahanLLMDraft,
    PetatahDraft,
    Source,
)

CREATIVE_LABEL = "AI-generated creative expression — not verified traditional Petatah-Petitih."
SOURCED_LABEL = "Ungkapan tercatat dalam sumber; belum divalidasi validator budaya."
PASAMBAHAN_LABEL = "AI-generated draft — not verified traditional Pasambahan."
PASAMBAHAN_NOTICE = "Urutan dan isi Alua Pasambahan perlu diperiksa guru atau praktisi adat sebelum digunakan."
NOT_FOUND = (
    "Belum ada ungkapan tervalidasi yang cocok di knowledge base. "
    "Gunakan mode creative untuk ungkapan buatan AI yang tidak terverifikasi."
)
_WORDS = {"short": 150, "medium": 300, "long": 500}
_TYPE_QUERY = {"petatah_petitih": "petatah petitih pepatah", "pasambahan": "pasambahan sambah kato"}


def generate_expressions(req: ExpressionRequest) -> ExpressionData:
    if req.mode == "verified":
        return _verified(req)
    brief = json.dumps(req.model_dump(exclude={"mode"}), ensure_ascii=False)
    refs = retrieval.retrieve(f"{_TYPE_QUERY[req.type]} {req.context} {req.purpose or ''}".strip(), limit=5)
    if req.type == "petatah_petitih":
        return _creative_petatah(brief, refs)
    return _creative_pasambahan(brief, _WORDS[req.length], refs)


def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", " ", text.lower())).strip()


def _references(refs: list[retrieval.Chunk]) -> str:
    if not refs:
        return "(Tidak ada rujukan di knowledge base.)"
    return "\n\n".join(f"[{i}] {c.source.document_title}\n{c.text}" for i, c in enumerate(refs, 1))


def _verified(req: ExpressionRequest) -> ExpressionData:
    found = retrieval.find_expressions(req.context, req.type)
    if not found:
        return ExpressionData(
            expressions=[], pasambahan_draft=None, sources=[], verification_status="not_found", notice=NOT_FOUND
        )
    return ExpressionData(
        expressions=[
            Expression(**f.expression.model_dump(), source=f.source, verification_status="verified", label=None)
            for f in found
        ],
        pasambahan_draft=None,
        sources=retrieval.unique_sources([f.source for f in found]),
        verification_status="verified",
        notice=None,
    )


def _creative_petatah(brief: str, refs: list[retrieval.Chunk]) -> ExpressionData:
    prompt = f"""Buat 3 ungkapan bergaya Petatah-Petitih Minangkabau untuk permintaan berikut.
Gunakan rujukan bernomor sebagai acuan pola, irama, dan diksi. Boleh memakai ungkapan yang tertulis di rujukan:
salin persis kata per kata dan isi reference dengan nomor rujukannya. Untuk ungkapan baru buatan Anda, isi reference null
dan jangan mengakuinya sebagai ungkapan adat asli.
text: ungkapan (bahasa Minang bila memungkinkan); meaning: arti dalam bahasa Indonesia; interpretation: makna budaya;
usage_context: kapan dipakai. Jika arti tidak dijelaskan rujukan, tulis tafsiran Anda secara hati-hati.

Rujukan:
{_references(refs)}

Permintaan: {brief}"""
    out = gemini.generate_json(prompt, PetatahDraft)
    expressions = []
    for e in out.expressions[:5]:
        ref = refs[e.reference - 1] if e.reference and 1 <= e.reference <= len(refs) else None
        # Code, not the model, decides whether the expression really comes from the source.
        found = ref is not None and len(_norm(e.text).split()) >= 3 and _norm(e.text) in _norm(ref.text)
        fields = e.model_dump(exclude={"reference"})
        expressions.append(
            Expression(**fields, source=ref.source, verification_status="unverified", label=SOURCED_LABEL)
            if found
            else Expression(**fields, source=None, verification_status="ai_generated", label=CREATIVE_LABEL)
        )
    sourced = [e.source for e in expressions if e.source is not None]
    return ExpressionData(
        expressions=expressions,
        pasambahan_draft=None,
        sources=retrieval.unique_sources(sourced),
        verification_status="ai_generated" if any(e.verification_status == "ai_generated" for e in expressions) else "unverified",
        notice=CREATIVE_LABEL if not sourced else f"{CREATIVE_LABEL} Ungkapan bersumber tetap perlu divalidasi.",
    )


def _creative_pasambahan(brief: str, words: int, refs: list[retrieval.Chunk]) -> ExpressionData:
    prompt = f"""Susun draft naskah pasambahan/sambutan bernuansa Minangkabau sekitar {words} kata untuk permintaan berikut.
Ikuti pola dan struktur rujukan bernomor (urutan sambah, sapaan, ungkapan adat, penutup) bila relevan.
Ini draft buatan AI: jangan mengklaimnya sebagai Alua Pasambahan adat yang baku.
opening: pembukaan; main_script: isi; closing: penutup; explanation: penjelasan singkat struktur dan makna dalam bahasa Indonesia;
used_sources: nomor rujukan yang benar-benar Anda jadikan acuan.

Rujukan:
{_references(refs)}

Permintaan: {brief}"""
    out = gemini.generate_json(prompt, PasambahanLLMDraft)
    used: list[Source] = retrieval.unique_sources([refs[i - 1].source for i in out.used_sources if 1 <= i <= len(refs)])
    return ExpressionData(
        expressions=[],
        pasambahan_draft=PasambahanDraft(**out.model_dump(exclude={"used_sources"})),
        sources=used,
        verification_status="ai_generated",
        notice=f"{PASAMBAHAN_LABEL} {PASAMBAHAN_NOTICE}",
    )
