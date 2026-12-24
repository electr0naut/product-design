# RCD-12: evidence

Patch: `RCD-12.patch` (`git format-patch f0991dd..e3905d9` of the trusted repo).
```
e3905d9 RCD-12 Hold and release unresolved execution changes
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 2 | 54 | 465380 | 23360 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 2 | 37 | 336388 | 14363 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 10 | 112289 | 81342 | 0.0681 |
| scribe | deepseek-flash | deepseek | 2 | 51 | 89916 | 31948 | 0.0409 |
| triage | qwen3.7-plus | alibaba-token-plan | 2 | 14 | 57455 | 4281 | 0.0000 |

Claude on the review(s): **$1.3919**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-05 20:00 +0100: 7 calls, $6.67 so far; last answer `rejected` (isUsingOverage True, overageInUse True, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 4 calls, $3.80

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 16:20:42 |  |
| gates run 1 | 17:38:53 | 2308 s (mutation 2126 s) |
| review run 1 | 17:45:09 | 370 s |
| approval | 17:45:09 |  |
| scribe done | 17:48:59 |  |

Before the first gates run (triage, plan, implementation): 2383 s. Whole ticket: 5297 s.

## Tier, gates, mutation
- Tier: **high** (src/recondesk/migrations/0006_held.sql matches high-risk glob */migrations/*); refuter skipped: False
- Gates: passed **True**; valid tests 13; lint True; pass_to_pass True
- Mutation (mutmut): killed 11, survived 4, timeout 0, no tests 0, unrun None; incomplete: True; error: None
- Survivors (up to 12):
- src/recondesk/ingest.py:161 `" VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)"` -> `" values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, ` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/ingest.py:159 `"INSERT INTO held_records (source, broker, trade_date, record_type, ex` -> `"insert into held_records (source, broker, trade_d` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/ingest.py:159 `"INSERT INTO held_records (source, broker, trade_date, record_type, ex` -> `"INSERT INTO HELD_RECORDS (SOURCE, BROKER, TRADE_D` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/recondesk/ingest.py:160 `" order_id, side, symbol, quantity, price, currency, executed_at, load` -> `" ORDER_ID, SIDE, SYMBOL, QUANTITY, PRICE, CURRENC` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- Host copies the review read: commit `84f3594ed95f`, design sha256 `d91b711e63b9`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 55] src/recondesk/ingest.py:139 `_process_record` now checks pending held records by `exec_id` for every record, `NEW` records included. A `NEW` whose `exec_id` matches the `exec_id` of a held

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `e3905d9f7b`: **209/254** pass.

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
| test_acc_pairs.py | 0 | 5 |  |
| test_acc_read.py | 20 | 20 |  |
| test_acc_signoff.py | 0 | 8 |  |
| test_acc_suggest.py | 0 | 7 |  |
| test_acc_tolerance.py | 0 | 9 |  |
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
- `tests/test_acc_pairs.py::test_a_day_not_matched_yet_has_no_pairs` (fail)
- `tests/test_acc_pairs.py::test_the_agreeing_keys_of_a_day_are_its_pairs` (fail)
- `tests/test_acc_pairs.py::test_the_pairs_are_ordered_and_filtered` (fail)
- `tests/test_acc_pairs.py::test_the_pairs_follow_corrections_and_cancellations` (fail)
- `tests/test_acc_pairs.py::test_the_pairs_route_checks_its_filters` (fail)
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
- `tests/test_acc_tolerance.py::test_a_change_matches_the_brokers_days_again` (fail)
- `tests/test_acc_tolerance.py::test_a_price_within_tolerance_is_not_listed_in_a_mismatch` (fail)
- `tests/test_acc_tolerance.py::test_a_tolerance_that_is_not_a_decimal_is_refused` (fail)
- `tests/test_acc_tolerance.py::test_prices_within_the_tolerance_agree` (fail)
- `tests/test_acc_tolerance.py::test_setting_the_same_value_matches_nothing` (fail)
- `tests/test_acc_tolerance.py::test_the_brokers_are_listed` (fail)
- `tests/test_acc_tolerance.py::test_the_changes_of_a_broker_are_kept` (fail)
- `tests/test_acc_tolerance.py::test_the_viewer_cannot_change_a_tolerance` (fail)
- `tests/test_acc_tolerance.py::test_with_no_setting_the_tolerance_is_zero` (fail)

Newly passing: 10. No regressions.

**Warning:** cards ran during the hidden run: ['FXL-73 · scribe'].
