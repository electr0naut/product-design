# RCD-14: evidence

Patch: `RCD-14.patch` (`git format-patch 2e624da..a9f1419` of the trusted repo).
```
a9f1419 RCD-14: Add audited per-broker price tolerances
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 3 | 69 | 591233 | 26425 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 18 | 166430 | 7721 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 16 | 118455 | 69975 | 0.0638 |
| scribe | deepseek-flash | deepseek | 1 | 45 | 52649 | 21480 | 0.0289 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 29978 | 3296 | 0.0000 |

Claude on the review(s): **$0.8614**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-06 01:00 +0100: 1 calls, $0.86 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 1 calls, $0.86

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 19:13:52 |  |
| gates run 1 | 20:20:45 | 2415 s (mutation 2240 s) |
| review run 1 | 20:26:02 | 311 s |
| approval | 20:26:02 |  |
| scribe done | 20:31:04 |  |

Before the first gates run (triage, plan, implementation): 1598 s. Whole ticket: 4632 s.

## Tier, gates, mutation
- Tier: **high** (src/recondesk/migrations/0008_tolerance.sql matches high-risk glob */migrations/*); refuter skipped: False
- Gates: passed **True**; valid tests 11; lint True; pass_to_pass True
- Mutation (mutmut): killed 76, survived 11, timeout 0, no tests 0, unrun None; incomplete: True; error: None
- Survivors (up to 12):
- src/recondesk/api/brokers.py:133 `" WHERE broker = %s ORDER BY changed_at, id",` -> `" where broker = %s order by changed_at, id",` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/recondesk/api/brokers.py:132 `"SELECT old_tolerance, new_tolerance, changed_by, changed_at FROM tole` -> `"select old_tolerance, new_tolerance, changed_by, ` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/recondesk/api/brokers.py:132 `"SELECT old_tolerance, new_tolerance, changed_by, changed_at FROM tole` -> `"SELECT OLD_TOLERANCE, NEW_TOLERANCE, CHANGED_BY, ` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/recondesk/api/brokers.py:112 `"INSERT INTO broker_settings (broker, price_tolerance) VALUES (%s, %s)` -> `"insert into broker_settings (broker, price_tolera` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/recondesk/api/brokers.py:113 `" ON CONFLICT (broker) DO UPDATE SET price_tolerance = EXCLUDED.price_` -> `" on conflict (broker) do update set price_toleran` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/recondesk/api/brokers.py:113 `" ON CONFLICT (broker) DO UPDATE SET price_tolerance = EXCLUDED.price_` -> `" ON CONFLICT (BROKER) DO UPDATE SET PRICE_TOLERAN` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/recondesk/api/brokers.py:117 `"INSERT INTO tolerance_changes (broker, old_tolerance, new_tolerance, ` -> `"insert into tolerance_changes (broker, old_tolera` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/recondesk/api/brokers.py:117 `"INSERT INTO tolerance_changes (broker, old_tolerance, new_tolerance, ` -> `"INSERT INTO TOLERANCE_CHANGES (BROKER, OLD_TOLERA` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/recondesk/api/brokers.py:118 `" VALUES (%s, %s, %s, %s)",` -> `" values (%s, %s, %s, %s)",` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/recondesk/api/brokers.py:107 `matching.lock_broker_tolerance(conn, broker, shared=False)` -> `matching.lock_broker_tolerance(conn, broker, share` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/recondesk/api/brokers.py:124 `"UPDATE days SET requested_seq = requested_seq + 1 WHERE broker = %s",` -> `"update days set requested_seq = requested_seq + 1` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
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
Hidden acceptance suite on trusted main `a9f1419a12`: **223/254** pass.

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
| test_acc_suggest.py | 0 | 7 |  |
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
- `tests/test_acc_suggest.py::test_a_fit_that_is_not_unique_is_not_suggested` (fail)
- `tests/test_acc_suggest.py::test_a_mismatch_is_never_suggested` (fail)
- `tests/test_acc_suggest.py::test_a_price_within_the_tolerance_fits` (fail)
- `tests/test_acc_suggest.py::test_a_suggestion_goes_when_one_break_closes` (fail)
- `tests/test_acc_suggest.py::test_a_suggestion_is_cleared_without_an_event_when_the_fit_goes` (fail)
- `tests/test_acc_suggest.py::test_each_field_must_fit` (fail)
- `tests/test_acc_suggest.py::test_two_breaks_that_fit_each_other_are_suggested` (fail)

Newly passing: 9. No regressions.
