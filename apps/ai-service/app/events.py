"""Cultural Event Planner: retrieve -> generate -> validate -> auto-revise (PRD 6.2)."""

import json

from app import gemini, retrieval
from app.constraints import validate_plan
from app.schemas import EventPlan, EventPlanDraft, EventRequest

MAX_REVISIONS = 2  # PRD 6.2: at most two auto-revisions, never retry forever


def _context(chunks: list[retrieval.Chunk]) -> str:
    if not chunks:
        return "(Tidak ada dokumen yang ditemukan di knowledge base.)"
    return "\n\n".join(
        f"[{c.source.document_title}, hal. {c.source.page or '-'}, {c.source.verification_status}]\n{c.text}"
        for c in chunks
    )


def _prompt(req: EventRequest, chunks: list[retrieval.Chunk]) -> str:
    data = json.dumps(req.model_dump(mode="json", by_alias=True), ensure_ascii=False, indent=2)
    return f"""Anda adalah perencana kegiatan budaya Minangkabau untuk guru Budaya Alam Minangkabau (BAM).
Susun rencana kegiatan lengkap dalam bahasa Indonesia.

Data kegiatan:
{data}

Konteks dari knowledge base:
{_context(chunks)}

Aturan wajib:
- Rundown memakai jam HH:MM (24 jam), berurutan, tidak tumpang tindih, dan rentang dari mulai kegiatan pertama sampai selesai kegiatan terakhir tidak lebih dari {req.duration_minutes} menit. Mulai pukul 08:00 jika jam tidak ditentukan.
- Total student_count seluruh kelompok harus tepat {req.participants}, setiap kelompok minimal 1 siswa.
- Usahakan jumlah quantity x unit_price seluruh equipment tidak melebihi {req.budget} rupiah. unit_price berupa bilangan bulat rupiah; barang yang sudah tersedia diberi unit_price 0.
- Gunakan harga pasar yang wajar di Sumatera Barat. Jangan menurunkan harga di bawah wajar atau menghapus kebutuhan pokok (misalnya makanan untuk seluruh peserta) hanya agar muat anggaran. Jika anggaran memang tidak cukup, biarkan totalnya melebihi anggaran.
- reference kurikulum dan source naskah HANYA boleh berisi judul dokumen persis dari konteks di atas. Jika tidak ada, isi null, status "suggestion", dan verification_status "unverified".
- Jangan mengarang judul buku, nomor halaman, atau klaim kurikulum resmi.
- Petatah-petitih yang tidak ada di konteks wajib verification_status "unverified".
- cultural_scripts memuat kind: opening, mc, cultural_introduction, petatah_petitih, closing.
"""


def _revision_prompt(prompt: str, draft: EventPlanDraft, violations: list[str]) -> str:
    issues = "\n".join(f"- {v}" for v in violations)
    return (
        f"{prompt}\nRencana sebelumnya:\n{draft.model_dump_json()}\n\n"
        f"Rencana tersebut melanggar batasan berikut. Perbaiki bagian yang melanggar dan kembalikan rencana lengkap:\n{issues}\n"
    )


def generate_event_plan(req: EventRequest) -> EventPlan:
    chunks = retrieval.retrieve(f"{req.event_type} {req.objective}")
    sources = retrieval.unique_sources([c.source for c in chunks])
    prompt = _prompt(req, chunks)

    draft = gemini.generate_json(prompt, EventPlanDraft)
    revision = 0
    while True:
        plan = validate_plan(draft, req, sources)
        if plan.validation.passed or revision == MAX_REVISIONS:
            break
        revision += 1
        draft = gemini.generate_json(_revision_prompt(prompt, draft, plan.validation.violations), EventPlanDraft)

    plan.validation.revision_count = revision
    if not plan.validation.passed:
        plan.validation.warnings.append(
            f"Rencana masih melanggar batasan setelah {MAX_REVISIONS} kali revisi otomatis. "
            "Sesuaikan anggaran, durasi, atau jumlah peserta."
        )
    return plan
