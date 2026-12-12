# RCD-16: evidence

Patch: `RCD-16.patch` (`git format-patch 224731c..a080ee6` of the trusted repo).
```
a080ee6 RCD-16: Confirm and reconcile operator pairs
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 26 | 216927 | 12751 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 22 | 181625 | 7412 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 10 | 80050 | 93558 | 0.0695 |
| scribe | deepseek-flash | deepseek | 1 | 39 | 53969 | 22772 | 0.0291 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 6 | 28846 | 2654 | 0.0000 |

Claude on the review(s): **$0.9328**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-06 01:00 +0100: 3 calls, $2.63 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 1 calls, $0.93

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 21:37:37 |  |
| gates run 1 | 22:35:31 | 2335 s (mutation 2170 s) |
| review run 1 | 22:42:10 | 393 s |
| approval | 22:42:10 |  |
| scribe done | 22:49:19 |  |

Before the first gates run (triage, plan, implementation): 1140 s. Whole ticket: 4302 s.

## Tier, gates, mutation
- Tier: **high** (src/recondesk/migrations/0010_operator_pairs.sql matches high-risk glob */migrations/*); refuter skipped: False
- Gates: passed **True**; valid tests 9; lint True; pass_to_pass True
- Mutation (mutmut): killed 124, survived 35, timeout 0, no tests 0, unrun None; incomplete: True; error: None
- Survivors (up to 12):
- src/recondesk/api/breaks.py:207 `"INSERT INTO operator_pairs (broker, trade_date, broker_execution_id, ` -> `"insert into operator_pairs (broker, trade_date, b` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/api/breaks.py:207 `"INSERT INTO operator_pairs (broker, trade_date, broker_execution_id, ` -> `"INSERT INTO OPERATOR_PAIRS (BROKER, TRADE_DATE, B` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/api/breaks.py:208 `" internal_execution_id, internal_version, confirmed_by)"` -> `" INTERNAL_EXECUTION_ID, INTERNAL_VERSION, CONFIRM` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/api/breaks.py:209 `" VALUES (%s, %s, %s, %s, %s, %s, %s)",` -> `" values (%s, %s, %s, %s, %s, %s, %s)",` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/api/breaks.py:172 `"SELECT id, broker, trade_date FROM breaks WHERE id IN (%s, %s)",` -> `"select id, broker, trade_date from breaks where i` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/api/breaks.py:215 `" suggested_break_id = NULL WHERE id IN (%s, %s)",` -> `" suggested_break_id = null where id in (%s, %s)",` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/api/breaks.py:220 `"INSERT INTO break_events (break_id, actor, event, detail)"` -> `"insert into break_events (break_id, actor, event,` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/api/breaks.py:220 `"INSERT INTO break_events (break_id, actor, event, detail)"` -> `"INSERT INTO BREAK_EVENTS (BREAK_ID, ACTOR, EVENT,` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/api/breaks.py:225 `"UPDATE days SET requested_seq = requested_seq + 1 WHERE broker = %s A` -> `"update days set requested_seq = requested_seq + 1` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/api/breaks.py:177 `raise ApiError(404, NOT_FOUND, "Not found.")` -> `raise ApiError(404, NOT_FOUND, None)` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/api/breaks.py:177 `raise ApiError(404, NOT_FOUND, "Not found.")` -> `raise ApiError(404, NOT_FOUND, "XXNot found.XX")` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/api/breaks.py:177 `raise ApiError(404, NOT_FOUND, "Not found.")` -> `raise ApiError(404, NOT_FOUND, "not found.")` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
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
Hidden acceptance suite on trusted main `a080ee6b56`: **239/254** pass.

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
| test_acc_operator.py | 9 | 9 |  |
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
- `tests/test_acc_signoff.py::test_a_day_being_matched_is_refused_first` (fail)
- `tests/test_acc_signoff.py::test_a_day_is_signed_off_once` (fail)
- `tests/test_acc_signoff.py::test_a_day_not_signed_off` (fail)
- `tests/test_acc_signoff.py::test_a_day_with_open_breaks_is_refused` (fail)
- `tests/test_acc_signoff.py::test_a_day_without_open_breaks_is_signed_off` (fail)
- `tests/test_acc_signoff.py::test_a_tolerance_change_skips_signed_off_days` (fail)
- `tests/test_acc_signoff.py::test_an_unknown_day_and_the_viewer_are_refused` (fail)
- `tests/test_acc_signoff.py::test_the_document_names_exactly_the_routes_of_both_phases` (fail)

Newly passing: 9. No regressions.
