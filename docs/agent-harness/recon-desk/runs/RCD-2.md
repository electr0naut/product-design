# RCD-2: evidence

Patch: `RCD-2.patch` (`git format-patch 5f08c78..6cc65eb` of the trusted repo).
```
6cc65eb RCD-2 fix 1: the documentation routes take an account too
8e347fd RCD-2: one error shape for every error, and the two accounts
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | deepseek-v4.1-flash-1017 | alibaba-token-plan | 2 | 79 | 124341 | 59698 | 0.0000 |
| planner | qwen3.7-plus | alibaba-token-plan | 1 | 12 | 80139 | 7995 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 11 | 42244 | 127340 | 0.0844 |
| scribe | deepseek-flash | deepseek | 1 | 49 | 58224 | 27970 | 0.0359 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 6 | 29493 | 3156 | 0.0000 |

Claude on the review(s): **$7.1801**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-01 20:40 +0100: 18 calls, $12.54 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 9 calls, $7.18

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 15:18:21 |  |
| gates run 1 | 15:30:58 | 44 s |
| review run 1 | 15:40:10 | 546 s |
| gates run 2 | 15:45:30 | 43 s |
| review run 2 | 15:51:25 | 349 s |
| approval | 15:51:25 |  |
| scribe done | 15:56:22 |  |

Before the first gates run (triage, plan, implementation): 714 s. Whole ticket: 2281 s.

## Tier, gates, mutation
- Tier: **high** (the diff changes 602 lines (limit 500)); refuter skipped: False
- Gates: passed **True**; valid tests 24; lint True; pass_to_pass True
- Mutation (mutmut): killed None, survived None, timeout None, no tests None, unrun None; incomplete: False; error: mutmut checked no mutant (236 not checked): assert str(path) not in source_file_mutation_data_by_path ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ AssertionError
- Survivors (up to 12):
none
- Host copies the review read: commit `df2321ea061b`, design sha256 `4909c66b1558`

## Reviews that led to a fix pass
### review 1 (cost $3.9968, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': ['F2', 'F3']})
- F1 [high, conf 92] src/recondesk/app.py:88 `create_app` leaves FastAPI's default `/openapi.json`, `/docs`, `/docs/oauth2-redirect` and `/redoc` routes turned on. They are outside `/api/`, so `AuthMiddleware` passes them through without checkin
- F2 [medium, conf 85] src/recondesk/app.py:88 The router's default `redirect_slashes` is still on. An unknown path that differs from a known one only by a trailing slash gets a 307 redirect with an empty body, not 404 `NOT_FOUND` in the error sha
- F3 [medium, conf 72] src/recondesk/app.py:77 `_first_parameter` returns the last element of the error's `loc`. For errors inside a list or a body, that can be an item index, a JSON character offset or a nested field, not the name of the paramete
- F1: proven=True (assertion failed) test `tests/test_framework_routes_auth.py::test_framework_routes_are_not_open_to_anonymous_requests`


## Findings and proofs (final review)
Findings:
- F1 [medium, conf 93] src/recondesk/errors.py:8 errors.py imports fastapi.responses.JSONResponse and builds HTTP responses (to_response, error_response). The design lets errors.py import only the standard lib
- F2 [medium, conf 82] src/recondesk/app.py:112 The app keeps FastAPI's default redirect_slashes=True. An unknown path that differs from a route only by a trailing slash gets a 307 with an empty body, not 404
- F3 [medium, conf 65] src/recondesk/app.py:101 _first_parameter returns the last element of the validation error's loc. When the fault is inside a parameter's value, such as a list item, that element is an i

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1', 'F2', 'F3']}

## Fix pass
pass 1 (review)

## Hidden acceptance suite
Hidden acceptance suite on trusted main `6cc65eb1c4`: **31/183** pass.

| file | passed | total | note |
|---|---|---|---|
| test_acc_accounts.py | 22 | 22 |  |
| test_acc_breaks.py | 0 | 16 |  |
| test_acc_days.py | 0 | 13 |  |
| test_acc_file.py | 1 | 70 |  |
| test_acc_health.py | 6 | 6 |  |
| test_acc_kit.py | 1 | 1 |  |
| test_acc_load.py | 0 | 27 |  |
| test_acc_openapi.py | 0 | 3 |  |
| test_acc_read.py | 0 | 20 |  |
| test_acc_worker.py | 1 | 5 |  |

Hidden files expected to pass in full once RCD-2 has landed:
- `test_acc_accounts.py`: 22 of 22 pass, met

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
- `tests/test_acc_days.py::test_an_unknown_day` (fail)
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
- `tests/test_acc_file.py::test_a_line_with_the_wrong_number_of_fields` (fail)
- `tests/test_acc_file.py::test_a_message_names_the_column_and_quotes_at_most_forty_characters` (fail)
- `tests/test_acc_file.py::test_a_new_record_must_not_name_another_execution` (fail)
- `tests/test_acc_file.py::test_a_record_gets_only_its_first_rejection` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[broker-BBBBBBBBBBBBBBBBB]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[broker-brk-1]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[broker-brk1]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[currency-EURO]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[currency-EU]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[currency-eur]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[exec_id-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[exec_id-E 1]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[exec_id-E\xf1]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[executed_at- 2026-12-01T09:30:00Z]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[executed_at-2026-12-01 09:30:00Z]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[executed_at-2026-12-01T09:30:00+00:00]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[executed_at-2026-12-01T09:30:00.1234567Z]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[executed_at-2026-12-01T09:30:00.Z]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[executed_at-2026-12-01T09:30:00]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[executed_at-2026-12-01T09:30:60Z]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[executed_at-2026-12-01T24:00:00Z]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[order_id-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[order_id-O\t1]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[price-+1]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[price--1]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[price-1.123456789]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[price-NaN]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[quantity--5]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[quantity-.5]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[quantity-0.0]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[quantity-0]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[quantity-1,000]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[quantity-100 ]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[quantity-1234567890123456789]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[quantity-1e3]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[quantity-5.]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[record_type-AMEND]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[record_type-new]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[side- BUY]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[side-Buy]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[side-SHORT]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[symbol-SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[symbol-VOD L]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[trade_date-01/12/2026]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[trade_date-2026-02-30]` (fail)
- `tests/test_acc_file.py::test_a_value_that_breaks_its_rule_is_rejected_on_its_column[trade_date-2026-1-01]` (fail)
- `tests/test_acc_file.py::test_an_empty_required_value_is_rejected_on_its_column[broker]` (fail)
- `tests/test_acc_file.py::test_an_empty_required_value_is_rejected_on_its_column[currency]` (fail)
- `tests/test_acc_file.py::test_an_empty_required_value_is_rejected_on_its_column[exec_id]` (fail)
- `tests/test_acc_file.py::test_an_empty_required_value_is_rejected_on_its_column[executed_at]` (fail)
- `tests/test_acc_file.py::test_an_empty_required_value_is_rejected_on_its_column[order_id]` (fail)
- `tests/test_acc_file.py::test_an_empty_required_value_is_rejected_on_its_column[price]` (fail)
- `tests/test_acc_file.py::test_an_empty_required_value_is_rejected_on_its_column[quantity]` (fail)
- `tests/test_acc_file.py::test_an_empty_required_value_is_rejected_on_its_column[record_type]` (fail)
- `tests/test_acc_file.py::test_an_empty_required_value_is_rejected_on_its_column[side]` (fail)
- `tests/test_acc_file.py::test_an_empty_required_value_is_rejected_on_its_column[symbol]` (fail)
- `tests/test_acc_file.py::test_an_empty_required_value_is_rejected_on_its_column[trade_date]` (fail)
- `tests/test_acc_file.py::test_conflicts_are_listed_with_no_column` (fail)
- `tests/test_acc_file.py::test_corrections_and_cancellations_are_not_supported_yet` (fail)
- `tests/test_acc_file.py::test_quoted_values_and_line_numbers` (fail)
- `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over0]` (fail)
- `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over1]` (fail)
- `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over2]` (fail)
- `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over3]` (fail)
- `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over4]` (fail)
- `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over5]` (fail)
- `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over6]` (fail)
- `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over7]` (fail)
- `tests/test_acc_file.py::test_values_at_the_edge_of_their_rule_are_accepted[over8]` (fail)
- `tests/test_acc_load.py::test_a_filename_that_looks_like_a_path_is_only_text` (fail)
- `tests/test_acc_load.py::test_a_missing_source_is_refused` (fail)
- `tests/test_acc_load.py::test_a_repeat_is_judged_by_value` (fail)
- `tests/test_acc_load.py::test_a_source_outside_the_two_is_refused[BROKER]` (fail)
- `tests/test_acc_load.py::test_a_source_outside_the_two_is_refused[Broker]` (fail)
- `tests/test_acc_load.py::test_a_source_outside_the_two_is_refused[]` (fail)
- `tests/test_acc_load.py::test_a_source_outside_the_two_is_refused[broker ]` (fail)
- `tests/test_acc_load.py::test_a_source_outside_the_two_is_refused[other]` (fail)
- `tests/test_acc_load.py::test_a_valid_file_is_accepted_and_described` (fail)
- `tests/test_acc_load.py::test_filename_is_optional_and_null_when_absent` (fail)
- `tests/test_acc_load.py::test_filename_length_limit` (fail)
- `tests/test_acc_load.py::test_header_freedoms` (fail)
- `tests/test_acc_load.py::test_repeats_and_conflicts_inside_one_file` (fail)
- `tests/test_acc_load.py::test_the_byte_limit` (fail)
- `tests/test_acc_load.py::test_the_record_limit` (fail)
- `tests/test_acc_load.py::test_the_same_file_twice_is_all_repeats` (fail)
- `tests/test_acc_load.py::test_the_same_key_in_the_other_source_or_day_or_broker_is_not_a_conflict` (fail)
- `tests/test_acc_load.py::test_the_same_key_with_other_content_is_a_conflict[currency-EUR]` (fail)
- `tests/test_acc_load.py::test_the_same_key_with_other_content_is_a_conflict[executed_at-2026-12-01T09:30:01Z]` (fail)
- `tests/test_acc_load.py::test_the_same_key_with_other_content_is_a_conflict[order_id-O2]` (fail)
- `tests/test_acc_load.py::test_the_same_key_with_other_content_is_a_conflict[price-72.6]` (fail)
- `tests/test_acc_load.py::test_the_same_key_with_other_content_is_a_conflict[quantity-100.00000001]` (fail)
- `tests/test_acc_load.py::test_the_same_key_with_other_content_is_a_conflict[side-SELL]` (fail)
- `tests/test_acc_load.py::test_the_same_key_with_other_content_is_a_conflict[symbol-vod.l]` (fail)
- `tests/test_acc_load.py::test_the_three_counts_add_up_to_the_records` (fail)
- `tests/test_acc_load.py::test_the_viewer_cannot_load` (fail)
- `tests/test_acc_load.py::test_whole_file_refusals_and_their_order` (fail)
- `tests/test_acc_openapi.py::test_the_default_document_pages_are_off` (fail)
- `tests/test_acc_openapi.py::test_the_document_is_behind_the_accounts` (fail)
- `tests/test_acc_openapi.py::test_the_document_names_exactly_the_routes_of_the_product` (fail)
- `tests/test_acc_read.py::test_a_refused_file_leaves_nothing_behind` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/executions-broker-BBBBBBBBBBBBBBBBB]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/executions-broker-x-1]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/executions-page--1]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/executions-page-0]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/executions-page-1.5]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/executions-page-one]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/executions-page_size-0]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/executions-page_size-501]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/executions-source-both]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/executions-trade_date-2026-02-30]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/executions-trade_date-yesterday]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/loads-page_size-many]` (fail)
- `tests/test_acc_read.py::test_a_value_outside_its_set_is_refused_by_name[/api/v1/loads-source-Broker]` (fail)
- `tests/test_acc_read.py::test_decimals_and_times_come_back_exact_and_as_strings` (fail)
- `tests/test_acc_read.py::test_executions_order_and_filters` (fail)
- `tests/test_acc_read.py::test_loads_are_kept_and_listed_newest_first` (fail)
- `tests/test_acc_read.py::test_paging` (fail)
- `tests/test_acc_read.py::test_text_that_looks_like_sql_is_only_text` (fail)
- `tests/test_acc_read.py::test_unknown_and_malformed_load_ids` (fail)
- `tests/test_acc_worker.py::test_a_load_is_matched_with_no_request` (fail)
- `tests/test_acc_worker.py::test_a_load_wakes_the_worker_long_before_its_timer` (fail)
- `tests/test_acc_worker.py::test_several_days_and_brokers_are_all_matched` (fail)
- `tests/test_acc_worker.py::test_the_worker_picks_up_days_left_waiting_by_an_earlier_run` (fail)

Newly passing: 22. No regressions.

**Warning:** the mutation run gave no result; the gates passed without it.
