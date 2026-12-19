from app.constraints import validate_plan
from app.schemas import EventPlanDraft, EventRequest, Source

REQ = EventRequest(
    event_type="Makan Bajamba",
    education_level="SD",
    **{"class": "V"},
    participants=90,
    duration_minutes=180,
    budget=2_000_000,
    objective="Mengenalkan tradisi dan nilai kebersamaan",
)


def draft(**overrides) -> EventPlanDraft:
    base = {
        "event_concept": {
            "name": "Makan Bajamba Kelas V",
            "description": "d",
            "objectives": ["o"],
            "cultural_values": ["kebersamaan"],
            "learning_targets": ["t"],
        },
        "curriculum_mapping": [
            {
                "education_level": "SD",
                "class_phase": "V",
                "topic": "Tradisi makan bersama",
                "relation_to_objective": "r",
                "reference": None,
                "status": "suggestion",
            }
        ],
        "rundown": [
            {"activity": "Pembukaan", "start_time": "08:00", "end_time": "08:30", "person_in_charge": "Guru", "description": "d"},
            {"activity": "Makan Bajamba", "start_time": "08:30", "end_time": "10:30", "person_in_charge": "Guru", "description": "d"},
            {"activity": "Penutup", "start_time": "10:30", "end_time": "11:00", "person_in_charge": "Guru", "description": "d"},
        ],
        "student_groups": [
            {"group_name": "A", "student_count": 45, "responsibility": "r", "equipment": []},
            {"group_name": "B", "student_count": 45, "responsibility": "r", "equipment": []},
        ],
        "equipment": [
            {"item": "Nasi dan lauk", "quantity": 90, "unit_price": 15_000, "notes": ""},
            {"item": "Tikar", "quantity": 10, "unit_price": 20_000, "notes": ""},
        ],
        "cultural_scripts": [
            {"kind": "opening", "content": "c", "source": None, "verification_status": "unverified"},
        ],
        "evaluation": {"indicators": [], "teacher_notes": "", "improvement_suggestions": []},
    }
    base.update(overrides)
    return EventPlanDraft.model_validate(base)


def test_valid_plan_passes_and_system_computes_budget():
    plan = validate_plan(draft(), REQ, [])
    assert plan.validation.passed, plan.validation.violations
    assert [e.subtotal for e in plan.equipment] == [1_350_000, 200_000]
    assert plan.budget.total == 1_550_000
    assert plan.budget.remaining == 450_000
    assert [r.duration_minutes for r in plan.rundown] == [30, 120, 30]


def test_budget_equal_to_limit_passes_over_limit_fails():
    exact = [{"item": "Paket", "quantity": 1, "unit_price": 2_000_000, "notes": ""}]
    assert validate_plan(draft(equipment=exact), REQ, []).validation.passed
    over = [{"item": "Paket", "quantity": 1, "unit_price": 2_000_001, "notes": ""}]
    plan = validate_plan(draft(equipment=over), REQ, [])
    assert not plan.validation.passed
    assert any("anggaran" in v.lower() for v in plan.validation.violations)


def test_negative_quantity_or_price_is_violation():
    bad = [{"item": "X", "quantity": -1, "unit_price": 1000, "notes": ""}]
    assert not validate_plan(draft(equipment=bad), REQ, []).validation.passed


def test_rundown_longer_than_available_duration_fails():
    rundown = [{"activity": "A", "start_time": "08:00", "end_time": "11:01", "person_in_charge": "G", "description": "d"}]
    plan = validate_plan(draft(rundown=rundown), REQ, [])
    assert not plan.validation.passed
    assert any("durasi" in v.lower() for v in plan.validation.violations)


def test_rundown_overlap_and_bad_times_fail():
    overlap = [
        {"activity": "A", "start_time": "08:00", "end_time": "09:00", "person_in_charge": "G", "description": "d"},
        {"activity": "B", "start_time": "08:30", "end_time": "09:30", "person_in_charge": "G", "description": "d"},
    ]
    assert not validate_plan(draft(rundown=overlap), REQ, []).validation.passed
    reversed_ = [{"activity": "A", "start_time": "09:00", "end_time": "08:00", "person_in_charge": "G", "description": "d"}]
    assert not validate_plan(draft(rundown=reversed_), REQ, []).validation.passed
    garbage = [{"activity": "A", "start_time": "jam 8", "end_time": "25:00", "person_in_charge": "G", "description": "d"}]
    assert not validate_plan(draft(rundown=garbage), REQ, []).validation.passed
    assert not validate_plan(draft(rundown=[]), REQ, []).validation.passed


def test_participant_sum_must_equal_participants():
    groups = [{"group_name": "A", "student_count": 89, "responsibility": "r", "equipment": []}]
    plan = validate_plan(draft(student_groups=groups), REQ, [])
    assert not plan.validation.passed
    assert any("peserta" in v.lower() for v in plan.validation.violations)
    assert not validate_plan(draft(student_groups=[]), REQ, []).validation.passed
    zero = [
        {"group_name": "A", "student_count": 90, "responsibility": "r", "equipment": []},
        {"group_name": "B", "student_count": 0, "responsibility": "r", "equipment": []},
    ]
    assert not validate_plan(draft(student_groups=zero), REQ, []).validation.passed


def test_unsourced_verified_claims_are_downgraded():
    scripts = [{"kind": "petatah_petitih", "content": "c", "source": "Buku Karangan AI", "verification_status": "verified"}]
    curriculum = [
        {
            "education_level": "SD",
            "class_phase": "V",
            "topic": "t",
            "relation_to_objective": "r",
            "reference": "Kurikulum Palsu hal. 3",
            "status": "sourced",
        }
    ]
    plan = validate_plan(draft(cultural_scripts=scripts, curriculum_mapping=curriculum), REQ, [])
    assert plan.cultural_scripts[0].verification_status == "unverified"
    assert plan.cultural_scripts[0].source is None
    assert plan.curriculum_mapping[0].status == "suggestion"
    assert plan.curriculum_mapping[0].reference is None
    assert plan.validation.passed  # downgrade is disclosed as warning, not a hard failure
    assert any("belum terverifikasi" in w for w in plan.validation.warnings)


def test_claims_backed_by_retrieved_verified_source_are_kept():
    src = Source(document_title="Buku BAM Kelas V", page=10, verification_status="verified")
    scripts = [{"kind": "petatah_petitih", "content": "c", "source": "Buku BAM Kelas V", "verification_status": "verified"}]
    plan = validate_plan(draft(cultural_scripts=scripts), REQ, [src])
    assert plan.cultural_scripts[0].verification_status == "verified"
    assert plan.sources == [src]


def test_missing_sources_are_disclosed():
    plan = validate_plan(draft(), REQ, [])
    assert any("sumber" in w.lower() for w in plan.validation.warnings)
