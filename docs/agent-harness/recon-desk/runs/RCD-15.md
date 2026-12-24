# RCD-15: evidence

Patch: `RCD-15.patch` (`git format-patch a9f1419..224731c` of the trusted repo).
```
224731c RCD-15: Suggest mutually unique missing breaks
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 22 | 178918 | 8313 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 17 | 152812 | 6365 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 12 | 184847 | 86226 | 0.0832 |
| scribe | deepseek-flash | deepseek | 1 | 44 | 49480 | 30724 | 0.0339 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 29284 | 2912 | 0.0000 |

Claude on the review(s): **$0.8392**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-06 01:00 +0100: 2 calls, $1.70 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 1 calls, $0.84

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 20:31:04 |  |
| gates run 1 | 21:23:58 | 2245 s (mutation 2086 s) |
| review run 1 | 21:30:08 | 364 s |
| approval | 21:30:08 |  |
| scribe done | 21:37:37 |  |

Before the first gates run (triage, plan, implementation): 930 s. Whole ticket: 3993 s.

## Tier, gates, mutation
- Tier: **high** (src/recondesk/migrations/0009_suggestions.sql matches high-risk glob */migrations/*); refuter skipped: False
- Gates: passed **True**; valid tests 9; lint True; pass_to_pass True
- Mutation (mutmut): killed 7, survived 0, timeout 0, no tests 0, unrun None; incomplete: True; error: None
- Survivors (up to 12):
none
- Host copies the review read: commit `84f3594ed95f`, design sha256 `d91b711e63b9`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
none

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': []}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `224731cba2`: **230/254** pass.

| file | passed | total | note |
|---|---|---|---|
| test_acc_accounts.py | 22 | 22 |  |
| test_acc_breaks.py | 16 | 16 |  |
| test_acc_days.py | 14 | 14 |  |
| test_acc_file.py | 69 | 69 |  |
| test_acc_health.py | 6 | 6 |  |
| test_acc_held.py | 10 | 10 |  |
| test_acc_kit.py | 1 | 1 |  |
| test_acc_late.py | 0 | 7 |  |
| test_acc_load.py | 27 | 27 |  |
| test_acc_openapi.py | 3 | 3 |  |
| test_acc_operator.py | 0 | 9 |  |
| test_acc_pairs.py | 5 | 5 |  |
| test_acc_read.py | 20 | 20 |  |
| test_acc_signoff.py | 0 | 8 |  |
| test_acc_suggest.py | 7 | 7 |  |
| test_acc_tolerance.py | 9 | 9 |  |
| test_acc_versions.py | 16 | 16 |  |
| test_acc_worker.py | 5 | 5 |  |

Host copies from commit `84f3594ed95f`: 18 hidden test files.

Retired on purpose (not counted): `tests/test_acc_file.py::test_corrections_and_cancellations_are_not_supported_yet`

Failing hidden tests, by name:
- `tests/test_acc_late.py::test_a_change_that_matching_does_not_see_leaves_the_sign_off` (fail)
- `tests/test_acc_late.py::test_a_new_break_after_sign_off_lifts_it_and_is_late` (fail)
- `tests/test_acc_late.py::test_a_pair_that_changes_basis_lifts_the_sign_off_without_late_breaks` (fail)
- `tests/test_acc_late.py::test_a_reopened_break_is_late` (fail)
- `tests/test_acc_late.py::test_breaks_of_a_day_never_signed_off_are_not_late` (fail)
- `tests/test_acc_late.py::test_repeats_leave_the_sign_off` (fail)
- `tests/test_acc_late.py::test_the_day_is_signed_off_again_and_the_break_stays_late` (fail)
- `tests/test_acc_operator.py::test_a_body_without_an_integer_with_is_refused` (fail)
- `tests/test_acc_operator.py::test_a_cancel_ends_the_operator_pair` (fail)
- `tests/test_acc_operator.py::test_a_correction_ends_the_operator_pair_and_reopens_both` (fail)
- `tests/test_acc_operator.py::test_a_day_being_matched_cannot_be_paired` (fail)
- `tests/test_acc_operator.py::test_an_execution_under_the_same_key_ends_the_operator_pair` (fail)
- `tests/test_acc_operator.py::test_breaks_not_suggested_to_each_other_are_refused` (fail)
- `tests/test_acc_operator.py::test_confirming_a_suggestion_closes_both_breaks` (fail)
- `tests/test_acc_operator.py::test_matching_again_keeps_the_operator_pair` (fail)
- `tests/test_acc_operator.py::test_only_a_current_suggestion_can_be_confirmed` (fail)
- `tests/test_acc_signoff.py::test_a_day_being_matched_is_refused_first` (fail)
- `tests/test_acc_signoff.py::test_a_day_is_signed_off_once` (fail)
- `tests/test_acc_signoff.py::test_a_day_not_signed_off` (fail)
- `tests/test_acc_signoff.py::test_a_day_with_open_breaks_is_refused` (fail)
- `tests/test_acc_signoff.py::test_a_day_without_open_breaks_is_signed_off` (fail)
- `tests/test_acc_signoff.py::test_a_tolerance_change_skips_signed_off_days` (fail)
- `tests/test_acc_signoff.py::test_an_unknown_day_and_the_viewer_are_refused` (fail)
- `tests/test_acc_signoff.py::test_the_document_names_exactly_the_routes_of_both_phases` (fail)

Newly passing: 7. No regressions.
