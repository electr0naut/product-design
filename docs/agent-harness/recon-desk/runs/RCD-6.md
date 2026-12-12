# RCD-6: evidence

Patch: `RCD-6.patch` (`git format-patch 3dec9dd..96b47db` of the trusted repo).
```
96b47db RCD-6: read loads, rejections and executions, a page at a time
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | deepseek-v4.1-flash-1017 | alibaba-token-plan | 8 | 46 | 132046 | 36660 | 0.0000 |
| planner | qwen3.7-plus | alibaba-token-plan | 4 | 16 | 117970 | 7527 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 8 | 100996 | 26307 | 0.0323 |
| scribe | deepseek-flash | deepseek | 1 | 44 | 45999 | 19257 | 0.0257 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 32633 | 4585 | 0.0000 |

Claude on the review(s): **$1.8450**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-02 01:40 +0100: 3 calls, $1.96 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 2 calls, $1.84

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 19:53:56 |  |
| gates run 1 | 20:23:18 | 608 s (mutation 343 s) |
| review run 1 | 20:26:29 | 185 s |
| approval | 20:26:29 |  |
| scribe done | 20:30:22 |  |

Before the first gates run (triage, plan, implementation): 1155 s. Whole ticket: 2186 s.

## Tier, gates, mutation
- Tier: **high** (the diff changes 862 lines (limit 500)); refuter skipped: False
- Gates: passed **True**; valid tests 25; lint True; pass_to_pass True
- Mutation (mutmut): killed 358, survived 1, timeout 33, no tests 0, unrun None; incomplete: False; error: None
- Survivors (up to 12):
- src/recondesk/api/loads.py:227 `"SELECT count(*) FROM load_rejections WHERE load_id = %s", (load_id,)` -> `"select count(*) from load_rejections where load_i` ACs ['AC3', 'AC8']
- Host copies the review read: commit `df2321ea061b`, design sha256 `4909c66b1558`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 50] src/recondesk/api/paging.py:50 `parse_page` accepts any run of digits with no upper bound, and `slice_for` turns it into an SQL OFFSET. A page number large enough to overflow a 64-bit offset 

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `96b47db765`: **144/183** pass.

| file | passed | total | note |
|---|---|---|---|
| test_acc_accounts.py | 22 | 22 |  |
| test_acc_breaks.py | 0 | 16 |  |
| test_acc_days.py | 1 | 13 |  |
| test_acc_file.py | 67 | 70 |  |
| test_acc_health.py | 6 | 6 |  |
| test_acc_kit.py | 1 | 1 |  |
| test_acc_load.py | 27 | 27 |  |
| test_acc_openapi.py | 0 | 3 |  |
| test_acc_read.py | 19 | 20 |  |
| test_acc_worker.py | 1 | 5 |  |

Hidden files expected to pass in full once RCD-6 has landed:
- `test_acc_file.py`: 67 of 70 pass, **NOT MET**
  - `tests/test_acc_file.py::test_a_record_gets_only_its_first_rejection` (fail)
  - `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over0]` (fail)
  - `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over6]` (fail)
- `test_acc_read.py`: 19 of 20 pass, **NOT MET**
  - `tests/test_acc_read.py::test_a_refused_file_leaves_nothing_behind` (fail)

Host copies from commit `df2321ea061b`: 10 hidden test files.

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
- `tests/test_acc_file.py::test_a_record_gets_only_its_first_rejection` (fail)
- `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over0]` (fail)
- `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over6]` (fail)
- `tests/test_acc_openapi.py::test_the_default_document_pages_are_off` (fail)
- `tests/test_acc_openapi.py::test_the_document_is_behind_the_accounts` (fail)
- `tests/test_acc_openapi.py::test_the_document_names_exactly_the_routes_of_the_product` (fail)
- `tests/test_acc_read.py::test_a_refused_file_leaves_nothing_behind` (fail)
- `tests/test_acc_worker.py::test_a_load_is_matched_with_no_request` (fail)
- `tests/test_acc_worker.py::test_a_load_wakes_the_worker_long_before_its_timer` (fail)
- `tests/test_acc_worker.py::test_several_days_and_brokers_are_all_matched` (fail)
- `tests/test_acc_worker.py::test_the_worker_picks_up_days_left_waiting_by_an_earlier_run` (fail)

Newly passing: 85. No regressions.

**The queue holds** (expected hidden tests not passing: test_acc_file.py 67 of 70, test_acc_read.py 19 of 20). Nothing after RCD-6 starts until a `release` decision for RCD-6 (or for a `hold before` card).
