"""Deterministic constraint engine (PRD 6.2, 7.4). No LLM calls here.

Budget, duration and participant numbers are recomputed from the plan's raw items;
totals reported by the LLM are never trusted. Cultural claims are only kept as
verified when they point at a source that retrieval actually returned.
"""

import re

from app.schemas import (
    Budget,
    BudgetItem,
    EquipmentItem,
    EventPlan,
    EventPlanDraft,
    EventRequest,
    RundownItem,
    Source,
    Validation,
)

_TIME = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")


def _minutes(value: str) -> int | None:
    m = _TIME.match(value.strip())
    return int(m[1]) * 60 + int(m[2]) if m else None


def _rupiah(n: int) -> str:
    return f"Rp{n:,}".replace(",", ".")


def validate_plan(draft: EventPlanDraft, req: EventRequest, sources: list[Source]) -> EventPlan:
    violations: list[str] = []
    warnings: list[str] = []
    known_titles = {s.document_title for s in sources}
    verified_titles = {s.document_title for s in sources if s.verification_status == "verified"}

    # 1. Budget
    equipment = []
    for e in draft.equipment:
        if e.quantity < 0 or e.unit_price < 0:
            violations.append(f"Item '{e.item}' memiliki jumlah atau harga negatif.")
        equipment.append(EquipmentItem(**e.model_dump(), subtotal=e.quantity * e.unit_price))
    total = sum(e.subtotal for e in equipment)
    budget = Budget(
        items=[BudgetItem(item=e.item, quantity=e.quantity, unit_cost=e.unit_price, subtotal=e.subtotal) for e in equipment],
        total=total,
        available=req.budget,
        remaining=req.budget - total,
    )
    if total > req.budget:
        violations.append(f"Total anggaran {_rupiah(total)} melebihi anggaran tersedia {_rupiah(req.budget)}.")

    # 2. Time. shortcut: events crossing midnight are rejected as invalid, fine for school events.
    rundown = []
    first_start = prev_end = None
    if not draft.rundown:
        violations.append("Rundown kosong.")
    for r in draft.rundown:
        start, end = _minutes(r.start_time), _minutes(r.end_time)
        if start is None or end is None:
            violations.append(f"Format jam kegiatan '{r.activity}' tidak valid (gunakan HH:MM).")
            rundown.append(RundownItem(**r.model_dump(), duration_minutes=0))
            continue
        if end <= start:
            violations.append(f"Kegiatan '{r.activity}' selesai sebelum atau tepat saat mulai.")
        if prev_end is not None and start < prev_end:
            violations.append(f"Kegiatan '{r.activity}' tumpang tindih dengan kegiatan sebelumnya.")
        rundown.append(RundownItem(**r.model_dump(), duration_minutes=max(end - start, 0)))
        first_start = start if first_start is None else first_start
        prev_end = end
    if first_start is not None and prev_end is not None and prev_end - first_start > req.duration_minutes:
        violations.append(
            f"Durasi rundown {prev_end - first_start} menit melebihi durasi tersedia {req.duration_minutes} menit."
        )

    # 3. Participants
    if not draft.student_groups:
        violations.append("Pembagian kelompok siswa kosong.")
    for g in draft.student_groups:
        if g.student_count <= 0:
            violations.append(f"Kelompok '{g.group_name}' harus memiliki minimal satu siswa.")
    assigned = sum(g.student_count for g in draft.student_groups)
    if assigned != req.participants:
        violations.append(f"Jumlah siswa dalam kelompok ({assigned}) tidak sama dengan jumlah peserta ({req.participants}).")

    # 4. Curriculum: a reference must be a retrieved source, otherwise it is only a suggestion.
    curriculum = [
        c if c.reference in known_titles else c.model_copy(update={"reference": None, "status": "suggestion"})
        for c in draft.curriculum_mapping
    ]
    if any(c.status == "suggestion" for c in curriculum):
        warnings.append("Pemetaan kurikulum bersifat saran dan belum didukung sumber resmi.")

    # 5. Cultural authenticity
    scripts = [
        s
        if s.verification_status == "verified" and s.source in verified_titles
        else s.model_copy(
            update={"verification_status": "unverified", "source": s.source if s.source in known_titles else None}
        )
        for s in draft.cultural_scripts
    ]
    if any(s.verification_status == "unverified" for s in scripts):
        warnings.append(
            "Sebagian naskah budaya/ungkapan adat belum terverifikasi; periksa dengan guru atau praktisi budaya sebelum digunakan."
        )

    # 6. Missing information
    if not sources:
        warnings.append("Tidak ada sumber knowledge base yang ditemukan; rencana disusun tanpa rujukan dokumen.")
    warnings.append("Harga satuan adalah estimasi AI; sesuaikan dengan harga setempat.")

    return EventPlan(
        event_concept=draft.event_concept,
        curriculum_mapping=curriculum,
        rundown=rundown,
        student_groups=draft.student_groups,
        equipment=equipment,
        budget=budget,
        cultural_scripts=scripts,
        evaluation=draft.evaluation,
        sources=sources,
        validation=Validation(passed=not violations, violations=violations, warnings=warnings, revision_count=0),
    )
