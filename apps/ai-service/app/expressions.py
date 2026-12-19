"""Petatah-Petitih & Pasambahan generator (PRD 6.3, 6.4)."""

import json

from app import gemini, retrieval
from app.schemas import Expression, ExpressionData, ExpressionRequest, PasambahanDraft, PetatahDraft

CREATIVE_LABEL = "AI-generated creative expression — not verified traditional Petatah-Petitih."
PASAMBAHAN_LABEL = "AI-generated draft — not verified traditional Pasambahan."
PASAMBAHAN_NOTICE = "Urutan dan isi Alua Pasambahan perlu diperiksa guru atau praktisi adat sebelum digunakan."
NOT_FOUND = (
    "Belum ada ungkapan tervalidasi yang cocok di knowledge base. "
    "Gunakan mode creative untuk ungkapan buatan AI yang tidak terverifikasi."
)
_WORDS = {"short": 150, "medium": 300, "long": 500}


def generate_expressions(req: ExpressionRequest) -> ExpressionData:
    if req.mode == "verified":
        return _verified(req)
    brief = json.dumps(req.model_dump(exclude={"mode"}), ensure_ascii=False)
    if req.type == "petatah_petitih":
        return _creative_petatah(brief)
    return _creative_pasambahan(brief, _WORDS[req.length])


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


def _creative_petatah(brief: str) -> ExpressionData:
    prompt = f"""Buat 3 ungkapan kreatif bergaya Petatah-Petitih Minangkabau yang terinspirasi nilai budaya, untuk permintaan berikut.
Ini ungkapan BARU buatan AI, bukan petatah-petitih tradisional: jangan mengaku sebagai ungkapan adat asli dan jangan menyebut sumber.
text: ungkapan (bahasa Minang bila memungkinkan); meaning: arti dalam bahasa Indonesia; interpretation: makna budaya; usage_context: kapan dipakai.
Permintaan: {brief}"""
    out = gemini.generate_json(prompt, PetatahDraft)
    return ExpressionData(
        expressions=[
            Expression(**e.model_dump(), source=None, verification_status="ai_generated", label=CREATIVE_LABEL)
            for e in out.expressions[:5]
        ],
        pasambahan_draft=None,
        sources=[],
        verification_status="ai_generated",
        notice=CREATIVE_LABEL,
    )


def _creative_pasambahan(brief: str, words: int) -> ExpressionData:
    prompt = f"""Susun draft naskah pasambahan/sambutan bernuansa Minangkabau sekitar {words} kata untuk permintaan berikut.
Ini draft buatan AI: jangan mengklaim sebagai Alua Pasambahan adat yang baku dan jangan menyebut sumber.
opening: pembukaan; main_script: isi; closing: penutup; explanation: penjelasan singkat struktur dan makna dalam bahasa Indonesia.
Permintaan: {brief}"""
    out = gemini.generate_json(prompt, PasambahanDraft)
    return ExpressionData(
        expressions=[],
        pasambahan_draft=out,
        sources=[],
        verification_status="ai_generated",
        notice=f"{PASAMBAHAN_LABEL} {PASAMBAHAN_NOTICE}",
    )
