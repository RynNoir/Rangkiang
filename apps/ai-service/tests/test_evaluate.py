from app.constraints import validate_plan
from app.evaluate import recheck, score, spread
from tests.test_constraints import REQ, draft


def test_spread_picks_distinct_evenly_spaced_indices():
    assert spread(1, 3) == [0]
    assert spread(2, 3) == [0, 1]
    assert spread(51, 3) == [0, 25, 50]


def q(expect, answered, hit, cited, expected="doc-a"):
    return {"expect": expect, "answered": answered, "retrieved_hit": hit, "cited": cited,
            "expected_document": expected if expect == "answer" else None}


def test_score_metrics():
    results = [
        q("answer", True, True, ["doc-a", "doc-b"]),
        q("answer", True, True, ["doc-b"]),
        q("answer", False, False, []),
        q("not_found", False, False, []),
        q("not_found", True, False, ["doc-c"]),
    ]
    events = [
        {"feasible": True, "passed": True, "violation_detected": False, "recheck_ok": True},
        {"feasible": False, "passed": True, "violation_detected": True, "recheck_ok": True},
    ]
    m = score(results, events)
    assert m["retrieval_hit_rate"] == 0.667
    assert m["answer_rate_in_scope"] == 0.667
    assert m["cites_expected_document"] == 0.5
    assert m["citation_precision"] == 0.333  # 1 of 3 citations points at the expected doc
    assert m["refusal_rate_out_of_scope"] == 0.5
    assert m["feasible_plans_passed"] == 1.0 and m["infeasible_violation_detected"] == 1.0


def test_score_handles_empty_groups():
    assert score([], [])["retrieval_hit_rate"] is None


def test_recheck_catches_a_false_pass():
    plan = validate_plan(draft(), REQ, [])
    assert recheck(plan, REQ)
    plan.validation.passed = True
    plan.student_groups[0].student_count = 1  # engine says passed, but groups no longer sum to 90
    assert not recheck(plan, REQ)
