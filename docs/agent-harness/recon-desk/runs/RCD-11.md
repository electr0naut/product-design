# RCD-11: evidence

Patch: `RCD-11.patch` (`git format-patch 6e4e344..f0991dd` of the trusted repo).
```
f0991dd RCD-11 Apply execution corrections and cancellations
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 5 | 117 | 1063804 | 49355 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 3 | 43 | 407037 | 19432 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 3 | 31 | 317376 | 250888 | 0.2058 |
| scribe | deepseek-flash | deepseek | 2 | 116 | 142463 | 62134 | 0.0813 |
| triage | qwen3.7-plus | alibaba-token-plan | 3 | 21 | 89390 | 9019 | 0.0000 |

Claude on the review(s): **$2.0027**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-05 15:00 +0100: 1 calls, $1.16 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 1 calls, $1.16
- `five_hour`, resets 2026-12-05 20:00 +0100: 4 calls, $4.41 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 2 calls, $2.00

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 11:26:07 |  |
| gates run 1 | 16:06:58 | 2587 s (mutation 2396 s) |
| review run 1 | 16:14:29 | 445 s |
| approval | 16:14:29 |  |
| scribe done | 16:20:42 |  |

Before the first gates run (triage, plan, implementation): 14265 s. Whole ticket: 17675 s.

## Tier, gates, mutation
- Tier: **high** (src/recondesk/migrations/0005_versions.sql matches high-risk glob */migrations/*); refuter skipped: False
- Gates: passed **True**; valid tests 16; lint True; pass_to_pass True
- Mutation (mutmut): killed 129, survived 41, timeout 0, no tests 0, unrun None; incomplete: True; error: None
- Survivors (up to 12):
- src/recondesk/api/executions.py:99 `raise _invalid("id", "id must be a whole number.")` -> `raise _invalid("id", "XXid must be a whole number.` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- src/recondesk/api/executions.py:99 `raise _invalid("id", "id must be a whole number.")` -> `raise _invalid("id", "ID MUST BE A WHOLE NUMBER.")` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- src/recondesk/api/executions.py:100 `digits = raw.lstrip("0") or "0"` -> `digits = raw.lstrip(None) or "0"` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- src/recondesk/api/executions.py:100 `digits = raw.lstrip("0") or "0"` -> `digits = raw.rstrip("0") or "0"` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- src/recondesk/api/executions.py:100 `digits = raw.lstrip("0") or "0"` -> `digits = raw.lstrip("XX0XX") or "0"` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- src/recondesk/api/executions.py:100 `digits = raw.lstrip("0") or "0"` -> `digits = raw.lstrip("0") or "XX0XX"` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- src/recondesk/api/executions.py:101 `if len(digits) > 19 or int(digits) > 2**63 - 1:` -> `if len(digits) > 19 and int(digits) > 2**63 - 1:` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- src/recondesk/api/executions.py:101 `if len(digits) > 19 or int(digits) > 2**63 - 1:` -> `if len(digits) >= 19 or int(digits) > 2**63 - 1:` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- src/recondesk/api/executions.py:101 `if len(digits) > 19 or int(digits) > 2**63 - 1:` -> `if len(digits) > 20 or int(digits) > 2**63 - 1:` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- src/recondesk/api/executions.py:101 `if len(digits) > 19 or int(digits) > 2**63 - 1:` -> `if len(digits) > 19 or int(digits) >= 2**63 - 1:` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- src/recondesk/api/executions.py:101 `if len(digits) > 19 or int(digits) > 2**63 - 1:` -> `if len(digits) > 19 or int(digits) > 2**63 + 1:` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- src/recondesk/api/executions.py:101 `if len(digits) > 19 or int(digits) > 2**63 - 1:` -> `if len(digits) > 19 or int(digits) > 2 * 63 - 1:` ACs ['AC4', 'AC5', 'AC6', 'AC9']
- Host copies the review read: commit `84f3594ed95f`, design sha256 `d91b711e63b9`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F2 [medium, conf 50] src/recondesk/ingest.py:157 The two new record rejections, REFERENCE_NOT_FOUND and ALREADY_CANCELLED, both blame column `ref_exec_id`. Their messages are fixed sentences that do not name t

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F2']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `f0991dd55b`: **199/254** pass.

| file | passed | total | note |
|---|---|---|---|
| test_acc_accounts.py | 22 | 22 |  |
| test_acc_breaks.py | 16 | 16 |  |
| test_acc_days.py | 14 | 14 |  |
| test_acc_file.py | 69 | 69 |  |
| test_acc_health.py | 6 | 6 |  |
| test_acc_held.py | 0 | 10 |  |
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
- `tests/test_acc_held.py::test_a_chain_loaded_backwards_ends_at_the_last_values` (fail)
- `tests/test_acc_held.py::test_a_correction_before_its_execution_in_one_file` (fail)
- `tests/test_acc_held.py::test_a_correction_before_its_execution_is_held` (fail)
- `tests/test_acc_held.py::test_a_held_cancel_of_an_execution_already_cancelled_is_rejected_on_release` (fail)
- `tests/test_acc_held.py::test_a_load_that_only_holds_asks_for_no_matching` (fail)
- `tests/test_acc_held.py::test_held_records_are_per_day_source_and_ordered` (fail)
- `tests/test_acc_held.py::test_the_counts_add_up_with_held_records` (fail)
- `tests/test_acc_held.py::test_the_execution_arriving_later_releases_the_held_correction` (fail)
- `tests/test_acc_held.py::test_the_held_route_checks_its_parameters` (fail)
- `tests/test_acc_held.py::test_the_same_held_record_loaded_again_is_a_repeat` (fail)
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

Newly passing: 16. No regressions.

**Warning:** cards ran during the hidden run: ['FXL-72 · scribe'].
