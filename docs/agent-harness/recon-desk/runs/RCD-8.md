# RCD-8: evidence

Patch: `RCD-8.patch` (`git format-patch 38d8ca7..706352b` of the trusted repo).
```
706352b RCD-8 fix 1: counts.agree as the last complete match left it
83a21df RCD-8: the worker, the days, and a health check that knows the worker
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | deepseek-v4.1-flash-1017 | alibaba-token-plan | 2 | 98 | 183471 | 69028 | 0.0000 |
| planner | qwen3.7-plus | alibaba-token-plan | 1 | 19 | 167178 | 7614 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 30 | 316454 | 98155 | 0.1150 |
| scribe | deepseek-flash | deepseek | 1 | 37 | 45488 | 21424 | 0.0258 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 28652 | 2547 | 0.0000 |

Claude on the review(s): **$1.8104**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-02 01:40 +0100: 9 calls, $5.56 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 3 calls, $1.70
- `five_hour`, resets 2026-12-02 06:40 +0100: 1 calls, $0.12 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 1 calls, $0.12

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 00:00:02 |  |
| gates run 1 | 00:32:13 | 914 s (mutation 722 s) |
| review run 1 | 00:39:51 | 452 s |
| gates run 2 | 00:57:10 | 671 s (mutation 470 s) |
| review run 2 | 01:01:00 | 225 s |
| approval | 01:01:00 |  |
| scribe done | 01:05:35 |  |

Before the first gates run (triage, plan, implementation): 1018 s. Whole ticket: 3933 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test tests/test_health.py); refuter skipped: False
- Gates: passed **True**; valid tests 18; lint True; pass_to_pass True
- Mutation (mutmut): killed 242, survived 4, timeout 18, no tests 0, unrun None; incomplete: False; error: None
- Survivors (up to 12):
- src/recondesk/api/days.py:158 `" WHERE broker_side.source = 'broker' AND broker_side.broker = %s"` -> `" where broker_side.source = 'broker' and broker_s` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC9']
- src/recondesk/api/days.py:78 `raise _invalid("trade_date", "trade_date must be a date, YYYY-MM-DD.")` -> `raise _invalid("trade_date", "trade_date must be a` ACs ['AC1', 'AC2', 'AC3', 'AC5', 'AC6', 'AC7', 'AC9']
- src/recondesk/worker.py:71 `interval = self.settings.worker_poll_ms / 1000` -> `interval = self.settings.worker_poll_ms * 1000` ACs ['AC1', 'AC6', 'AC7', 'AC8']
- src/recondesk/worker.py:58 `self._thread.join(STOP_TIMEOUT_S)` -> `self._thread.join(None)` ACs ['AC1', 'AC6', 'AC7', 'AC8']
- Host copies the review read: commit `229d242ddfc1`, design sha256 `4909c66b1558`

## Reviews that led to a fix pass
### review 1 (cost $1.695, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': []})
- F1 [high, conf 75] src/recondesk/api/days.py:146 counts.agree is worked out from the executions stored now and the open breaks, not from what the last complete match left.
- F1: proven=True (assertion failed) test `tests/test_days_agree_before_match.py::test_agree_stays_zero_until_the_day_is_matched`


## Findings and proofs (final review)
Findings:
none

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': []}

## Fix pass
pass 1 (review)

## Hidden acceptance suite
Hidden acceptance suite on trusted main `706352bf4b`: **165/184** pass.

| file | passed | total | note |
|---|---|---|---|
| test_acc_accounts.py | 22 | 22 |  |
| test_acc_breaks.py | 0 | 16 |  |
| test_acc_days.py | 14 | 14 |  |
| test_acc_file.py | 70 | 70 |  |
| test_acc_health.py | 6 | 6 |  |
| test_acc_kit.py | 1 | 1 |  |
| test_acc_load.py | 27 | 27 |  |
| test_acc_openapi.py | 0 | 3 |  |
| test_acc_read.py | 20 | 20 |  |
| test_acc_worker.py | 5 | 5 |  |

Hidden files expected to pass in full once RCD-8 has landed:
- `test_acc_days.py`: 14 of 14 pass, met
- `test_acc_worker.py`: 5 of 5 pass, met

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
- `tests/test_acc_openapi.py::test_the_default_document_pages_are_off` (fail)
- `tests/test_acc_openapi.py::test_the_document_is_behind_the_accounts` (fail)
- `tests/test_acc_openapi.py::test_the_document_names_exactly_the_routes_of_the_product` (fail)

Newly passing: 17. No regressions.
