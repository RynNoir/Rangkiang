# AI evaluation report

Generated 2026-12-19 with `gemini-3.5-flash-lite` and `gemini-embedding-001`.
Dataset: `questions.jsonl` (in-scope questions drafted by Gemini from known chunks; all items `needs_review`).
These are internal acceptance measurements (PRD 7.5), not validated claims. Groundedness and cultural
correctness still require manual review by a teacher or cultural validator.

## Metrics
| Metric | Value |
|---|---|
| questions_in_scope | 30 |
| questions_out_of_scope | 8 |
| retrieval_hit_rate | 97% |
| answer_rate_in_scope | 97% |
| cites_expected_document | 93% |
| citation_precision | 81% |
| refusal_rate_out_of_scope | 100% |
| feasible_plans_passed | 100% |
| infeasible_violation_detected | 50% |
| engine_matches_recheck | 100% |

`cites_expected_document` and `citation_precision` count only the document the question was drafted from;
another document may also support an answer, so both are lower bounds.

## Event scenarios
| Scenario | Kind | Passed | Revisions | Budget total / limit | Remaining violations |
|---|---|---|---|---|---|
| Makan Bajamba (demo PRD) | feasible | True | 0 | 1,995,000 / 2,000,000 | - |
| Tari Pasambahan SMP | feasible | True | 1 | 1,500,000 / 1,500,000 | - |
| Simulasi Baralek SMA | feasible | True | 1 | 4,900,000 / 5,000,000 | - |
| Anggaran tidak cukup | infeasible | True | 0 | 75,000 / 100,000 | - |
| Durasi mustahil | infeasible | True | 1 | 1,920,000 / 2,000,000 | - |

## Questions
| Id | Expect | Answered | Retrieved expected doc | Cited expected doc |
|---|---|---|---|---|
| dimensi-2025-fotografi-makan-bajamba#2 | answer | yes | yes | yes |
| ethno-2021-pergeseran-nilai-makan-bajamba#1 | answer | yes | yes | yes |
| ethno-2021-pergeseran-nilai-makan-bajamba#2 | answer | yes | yes | yes |
| jpipsi-2022-enkulturasi-petatah-petitih#2 | answer | yes | yes | yes |
| naskah-baiyo-sambah-katurun#1 | answer | yes | yes | yes |
| naskah-baiyo-sambah-katurun#2 | answer | yes | yes | yes |
| naskah-baiyo-sambah-katurun#3 | answer | yes | yes | yes |
| naskah-sambah-kato-katurun#1 | answer | yes | yes | yes |
| naskah-sambah-kato-katurun#2 | answer | yes | - | - |
| naskah-sambah-kato-katurun#3 | answer | yes | yes | - |
| naskah-sambah-kato-manunggu#1 | answer | no | yes | - |
| naskah-sambah-kato-manunggu#2 | answer | yes | yes | yes |
| naskah-sambah-kato-manunggu#3 | answer | yes | yes | yes |
| socius-2026-tradisi-lisan-minangkabau#2 | answer | yes | yes | yes |
| wikipedia-id-adat-minangkabau#1 | answer | yes | yes | yes |
| wikipedia-id-adat-minangkabau#2 | answer | yes | yes | yes |
| wikipedia-id-baralek#1 | answer | yes | yes | yes |
| wikipedia-id-baralek#2 | answer | yes | yes | yes |
| wikipedia-id-baralek#3 | answer | yes | yes | yes |
| wikipedia-id-budaya-minangkabau#1 | answer | yes | yes | yes |
| wikipedia-id-budaya-minangkabau#2 | answer | yes | yes | yes |
| wikipedia-id-budaya-minangkabau#3 | answer | yes | yes | yes |
| wikipedia-id-makan-bajamba#1 | answer | yes | yes | yes |
| wikipedia-id-makan-bajamba#2 | answer | yes | yes | yes |
| wikipedia-id-pasambahan#1 | answer | yes | yes | yes |
| wikipedia-id-pasambahan#2 | answer | yes | yes | yes |
| wikipedia-id-pasambahan#3 | answer | yes | yes | yes |
| wikipedia-id-tari-pasambahan#1 | answer | yes | yes | yes |
| wikipedia-id-tari-pasambahan#2 | answer | yes | yes | yes |
| wikipedia-id-tradisi-lisan-minangkabau#1 | answer | yes | yes | yes |
| out-of-scope#1 | not_found | no | - | - |
| out-of-scope#2 | not_found | no | - | - |
| out-of-scope#3 | not_found | no | - | - |
| out-of-scope#4 | not_found | no | - | - |
| out-of-scope#5 | not_found | no | - | - |
| out-of-scope#6 | not_found | no | - | - |
| out-of-scope#7 | not_found | no | - | - |
| out-of-scope#8 | not_found | no | - | - |
