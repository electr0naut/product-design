# RCD-1: evidence

Patch: `RCD-1.patch` (`git format-patch 17654ed..5f08c78` of the trusted repo).
```
5f08c78 RCD-1: keep the database URL out of Settings' text form
f62d008 RCD-1: package skeleton, settings, migrations and the health check
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | deepseek-v4.1-flash-1017 | alibaba-token-plan | 2 | 58 | 120252 | 41425 | 0.0000 |
| planner | qwen3.7-plus | alibaba-token-plan | 1 | 10 | 68111 | 6939 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 5 | 14831 | 120598 | 0.0751 |
| scribe | deepseek-flash | deepseek | 1 | 37 | 53792 | 15864 | 0.0232 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 9 | 31452 | 3035 | 0.0000 |

Claude on the review(s): **$5.3633**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-01 20:40 +0100: 9 calls, $5.36 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 9 calls, $5.36

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 14:44:08 |  |
| gates run 1 | 14:56:02 | 66 s |
| review run 1 | 15:03:07 | 419 s |
| gates run 2 | 15:06:48 | 66 s |
| review run 2 | 15:13:15 | 382 s |
| approval | 15:13:15 |  |
| scribe done | 15:18:21 |  |

Before the first gates run (triage, plan, implementation): 648 s. Whole ticket: 2052 s.

## Tier, gates, mutation
- Tier: **high** (src/recondesk/migrations/0001_schema_migrations.sql matches high-risk glob */migrations/*); refuter skipped: False
- Gates: passed **True**; valid tests 16; lint True; pass_to_pass True
- Mutation (mutmut): killed None, survived None, timeout None, no tests None, unrun None; incomplete: False; error: mutmut checked no mutant (171 not checked): assert str(path) not in source_file_mutation_data_by_path ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ AssertionError
- Survivors (up to 12):
none
- Host copies the review read: commit `df2321ea061b`, design sha256 `4909c66b1558`

## Reviews that led to a fix pass
### review 1 (cost $2.944, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': ['F2', 'F3']})
- F1 [high, conf 80] src/recondesk/settings.py:72 The custom `Settings.__repr__` (also used for `str`) prints `database_url` unmasked. Any password inside the connection string therefore appears in the text form of Settings. Only the operator and vie
- F2 [medium, conf 70] src/recondesk/migrate.py:84 `_discover` silently skips any file whose suffix is not exactly `.sql`, before it checks the name. Such files are not named `NNNN_name.sql`, but `upgrade` does not raise for them and goes on to apply 
- F3 [medium, conf 65] src/recondesk/api/health.py:30 `api/health.py` runs SQL itself with `conn.execute("SELECT 1")`. The design allows SQL only in `db.py`, `migrate.py`, `ingest.py`, `matching.py` and `worker.py`, so the probe belongs in one of those, 
- F1: proven=True (assertion failed) test `tests/test_settings_repr_database_url.py::test_repr_and_str_hide_database_url_password`


## Findings and proofs (final review)
Findings:
- F1 [medium, conf 90] src/recondesk/migrate.py:84 `_discover` silently skips any file whose suffix is not exactly `.sql` before it checks the name. A wrongly named file in the migrations folder therefore does n
- F2 [medium, conf 75] src/recondesk/api/health.py:30 `api/health.py` runs SQL itself with `conn.execute("SELECT 1")`. The design allows only db.py, migrate.py, ingest.py, matching.py and worker.py to run SQL. The 
- F3 [medium, conf 55] src/recondesk/db.py:10 `db.connect` lets psycopg's errors through unchanged, and the lifespan's `migrate.upgrade` does not catch them. For a malformed connection string, libpq's messa

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1', 'F2', 'F3']}

## Fix pass
pass 1 (review)

## Hidden acceptance suite
Hidden acceptance suite on trusted main `5f08c7847f`: **9/183** pass.

| file | passed | total | note |
|---|---|---|---|
| test_acc_accounts.py | 1 | 22 |  |
| test_acc_breaks.py | 0 | 16 |  |
| test_acc_days.py | 0 | 13 |  |
| test_acc_file.py | 0 | 70 |  |
| test_acc_health.py | 6 | 6 |  |
| test_acc_kit.py | 1 | 1 |  |
| test_acc_load.py | 0 | 27 |  |
| test_acc_openapi.py | 0 | 3 |  |
| test_acc_read.py | 0 | 20 |  |
| test_acc_worker.py | 1 | 5 |  |

Hidden files expected to pass in full once RCD-1 has landed:
- `test_acc_health.py`: 6 of 6 pass, met
- `test_acc_kit.py`: 1 of 1 pass, met

Host copies from commit `df2321ea061b`: 10 hidden test files.

Failing hidden tests, by name:
- `tests/test_acc_accounts.py::test_a_password_with_a_colon_and_other_alphabets_works` (fail)
- `tests/test_acc_accounts.py::test_each_account_is_recognised` (fail)
- `tests/test_acc_accounts.py::test_every_refusal_of_credentials_is_the_same_answer` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/other-DELETE]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/other-PATCH]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/other-POST]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/other-PUT]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/loads-DELETE]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/loads-PATCH]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/loads-POST]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/loads-PUT]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/nothing-here-DELETE]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/nothing-here-PATCH]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/nothing-here-POST]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/nothing-here-PUT]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/whoami-DELETE]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/whoami-PATCH]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/whoami-POST]` (fail)
- `tests/test_acc_accounts.py::test_the_viewer_can_change_nothing[/api/v1/whoami-PUT]` (fail)
- `tests/test_acc_accounts.py::test_unknown_paths_and_methods` (fail)
- `tests/test_acc_accounts.py::test_without_credentials_every_api_path_is_401` (fail)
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
- `tests/test_acc_file.py::test_rejections_of_an_unknown_load` (fail)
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

Newly passing: 9. No regressions.

**Warning:** the mutation run gave no result; the gates passed without it.
