# RCD-7: evidence

Patch: `RCD-7.patch` (`git format-patch 46a2228..38d8ca7` of the trusted repo).
```
38d8ca7 RCD-7: match a day and keep its breaks
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | deepseek-v4.1-flash-1017 | alibaba-token-plan | 1 | 37 | 76632 | 40314 | 0.0000 |
| planner | qwen3.7-plus | alibaba-token-plan | 1 | 13 | 97101 | 9268 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 8 | 69908 | 22956 | 0.0253 |
| scribe | deepseek-flash | deepseek | 1 | 31 | 46712 | 16198 | 0.0219 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 70436 | 7325 | 0.0000 |

Claude on the review(s): **$1.1670**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-02 01:40 +0100: 6 calls, $3.86 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 2 calls, $1.17

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 23:24:14 |  |
| gates run 1 | 23:52:46 | 706 s (mutation 612 s) |
| review run 1 | 23:55:33 | 161 s |
| approval | 23:55:33 |  |
| scribe done | 00:00:02 |  |

Before the first gates run (triage, plan, implementation): 1007 s. Whole ticket: 2148 s.

## Tier, gates, mutation
- Tier: **high** (src/recondesk/migrations/0004_breaks.sql matches high-risk glob */migrations/*); refuter skipped: False
- Gates: passed **True**; valid tests 16; lint True; pass_to_pass True
- Mutation (mutmut): killed 178, survived 5, timeout 155, no tests 0, unrun None; incomplete: False; error: None
- Survivors (up to 12):
- src/recondesk/matching.py:186 `"SELECT id, type, state, fields FROM breaks"` -> `"select id, type, state, fields from breaks"` ACs ['AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/recondesk/matching.py:222 `"UPDATE breaks SET type = %s, fields = %s WHERE id = %s",` -> `"update breaks set type = %s, fields = %s where id` ACs ['AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/recondesk/matching.py:146 `return 0 if row is None else int(row[0])` -> `return 0 if (row is None) or True else int(row[0])` ACs ['AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/recondesk/matching.py:146 `return 0 if row is None else int(row[0])` -> `return 0 if row is not None else int(row[0])` ACs ['AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/recondesk/matching.py:132 `"SELECT requested_seq FROM days WHERE broker = %s AND trade_date = %s ` -> `"select requested_seq from days where broker = %s ` ACs ['AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- Host copies the review read: commit `229d242ddfc1`, design sha256 `4909c66b1558`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 50] src/recondesk/migrations/0004_breaks.sql:1 The breaks migration is named 0004_breaks.sql, but the ticket names it 0003_breaks.sql.

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `38d8ca7ef3`: **148/184** pass.

| file | passed | total | note |
|---|---|---|---|
| test_acc_accounts.py | 22 | 22 |  |
| test_acc_breaks.py | 0 | 16 |  |
| test_acc_days.py | 1 | 14 |  |
| test_acc_file.py | 70 | 70 |  |
| test_acc_health.py | 6 | 6 |  |
| test_acc_kit.py | 1 | 1 |  |
| test_acc_load.py | 27 | 27 |  |
| test_acc_openapi.py | 0 | 3 |  |
| test_acc_read.py | 20 | 20 |  |
| test_acc_worker.py | 1 | 5 |  |

Host copies from commit `229d242ddfc1`: 10 hidden test files.

Failing hidden tests, by name:
- `tests/test_acc_breaks.py::test_a_break_closes_itself_when_the_other_side_arrives_and_agrees` (fail)
- `tests/test_acc_breaks.py::test_a_mismatch_names_every_field_that_differs_in_order` (fail)
- `tests/test_acc_breaks.py::test_a_missing_break_becomes_a_mismatch_and_keeps_its_id` (fail)
- `tests/test_acc_breaks.py::test_at_most_one_break_per_key_and_keys_do_not_cross_days_or_brokers` (fail)
- `tests/test_acc_breaks.py::test_break_filters_outside_their_set[broker-x-1]` (fail)
- `tests/test_acc_breaks.py::test_break_filters_outside_their_set[page_size-501]` (fail)
- `tests/test_acc_breaks.py::test_break_filters_outside_their_set[state-ANY]` (fail)
- `tests/test_acc_breaks.py::test_break_filters_outside_their_set[state-open]` (fail)
- `tests/test_acc_breaks.py::test_break_filters_outside_their_set[trade_date-2026-13-01]` (fail)
- `tests/test_acc_breaks.py::test_break_filters_outside_their_set[type-OTHER]` (fail)
- `tests/test_acc_breaks.py::test_break_filters_outside_their_set[type-mismatch]` (fail)
- `tests/test_acc_breaks.py::test_filters` (fail)
- `tests/test_acc_breaks.py::test_matching_again_changes_nothing` (fail)
- `tests/test_acc_breaks.py::test_one_break_of_each_type` (fail)
- `tests/test_acc_breaks.py::test_the_viewer_reads_breaks_and_changes_none` (fail)
- `tests/test_acc_breaks.py::test_unknown_and_malformed_break_ids` (fail)
- `tests/test_acc_days.py::test_a_day_waits_until_it_is_matched` (fail)
- `tests/test_acc_days.py::test_a_load_of_repeats_or_rejections_only_wakes_no_day` (fail)
- `tests/test_acc_days.py::test_a_refused_file_wakes_no_day` (fail)
- `tests/test_acc_days.py::test_counts_of_a_mixed_day` (fail)
- `tests/test_acc_days.py::test_day_parameters_outside_their_set[/api/v1/days/BRK1/2026-02-30-trade_date]` (fail)
- `tests/test_acc_days.py::test_day_parameters_outside_their_set[/api/v1/days/BRK1/today-trade_date]` (fail)
- `tests/test_acc_days.py::test_day_parameters_outside_their_set[/api/v1/days/x-1/2026-12-01-broker]` (fail)
- `tests/test_acc_days.py::test_day_parameters_outside_their_set[/api/v1/days?broker=x-1-broker]` (fail)
- `tests/test_acc_days.py::test_day_parameters_outside_their_set[/api/v1/days?page=0-page]` (fail)
- `tests/test_acc_days.py::test_days_are_listed_newest_date_first_then_by_broker` (fail)
- `tests/test_acc_days.py::test_only_days_that_got_new_executions_wait_again` (fail)
- `tests/test_acc_days.py::test_stored_counts_move_at_once_and_match_counts_wait` (fail)
- `tests/test_acc_days.py::test_values_equal_by_value_agree_and_times_are_not_compared` (fail)
- `tests/test_acc_openapi.py::test_the_default_document_pages_are_off` (fail)
- `tests/test_acc_openapi.py::test_the_document_is_behind_the_accounts` (fail)
- `tests/test_acc_openapi.py::test_the_document_names_exactly_the_routes_of_the_product` (fail)
- `tests/test_acc_worker.py::test_a_load_is_matched_with_no_request` (fail)
- `tests/test_acc_worker.py::test_a_load_wakes_the_worker_long_before_its_timer` (fail)
- `tests/test_acc_worker.py::test_several_days_and_brokers_are_all_matched` (fail)
- `tests/test_acc_worker.py::test_the_worker_picks_up_days_left_waiting_by_an_earlier_run` (fail)

Newly passing: 0. No regressions.
