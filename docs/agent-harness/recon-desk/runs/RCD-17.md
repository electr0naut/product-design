# RCD-17: evidence

Patch: `RCD-17.patch` (`git format-patch a080ee6..135a760` of the trusted repo).
```
135a760 RCD-17: Add day sign-off and history
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 28 | 251548 | 10603 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 15 | 136640 | 6614 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 11 | 182390 | 46769 | 0.0584 |
| scribe | deepseek-flash | deepseek | 1 | 37 | 58877 | 17364 | 0.0249 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 5 | 26747 | 2194 | 0.0000 |

Claude on the review(s): **$0.8499**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-06 01:00 +0100: 4 calls, $3.48 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 1 calls, $0.85

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 22:49:19 |  |
| gates run 1 | 23:44:51 | 2236 s (mutation 2074 s) |
| review run 1 | 23:48:19 | 202 s |
| approval | 23:48:19 |  |
| scribe done | 00:00:39 |  |

Before the first gates run (triage, plan, implementation): 1096 s. Whole ticket: 4280 s.

## Tier, gates, mutation
- Tier: **high** (src/recondesk/migrations/0011_signoff.sql matches high-risk glob */migrations/*); refuter skipped: False
- Gates: passed **True**; valid tests 8; lint True; pass_to_pass True
- Mutation (mutmut): killed 37, survived 4, timeout 0, no tests 0, unrun None; incomplete: True; error: None
- Survivors (up to 12):
- src/recondesk/api/brokers.py:124 `"UPDATE days SET requested_seq = requested_seq + 1"` -> `"update days set requested_seq = requested_seq + 1` ACs ['AC5']
- src/recondesk/api/brokers.py:124 `"UPDATE days SET requested_seq = requested_seq + 1"` -> `"UPDATE DAYS SET REQUESTED_SEQ = REQUESTED_SEQ + 1` ACs ['AC5']
- src/recondesk/api/brokers.py:125 `" WHERE broker = %s AND signoff_id IS NULL",` -> `" where broker = %s and signoff_id is null",` ACs ['AC5']
- src/recondesk/api/days.py:210 `where = "" if broker is None else " WHERE d.broker = %s"` -> `where = "" if broker is None else " where d.broker` ACs ['AC1', 'AC6']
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
Hidden acceptance suite on trusted main `135a76011b`: **249/254** pass.

| file | passed | total | note |
|---|---|---|---|
| test_acc_accounts.py | 22 | 22 |  |
| test_acc_breaks.py | 16 | 16 |  |
| test_acc_days.py | 14 | 14 |  |
| test_acc_file.py | 69 | 69 |  |
| test_acc_health.py | 6 | 6 |  |
| test_acc_held.py | 10 | 10 |  |
| test_acc_kit.py | 1 | 1 |  |
| test_acc_late.py | 2 | 7 |  |
| test_acc_load.py | 27 | 27 |  |
| test_acc_openapi.py | 3 | 3 |  |
| test_acc_operator.py | 9 | 9 |  |
| test_acc_pairs.py | 5 | 5 |  |
| test_acc_read.py | 20 | 20 |  |
| test_acc_signoff.py | 8 | 8 |  |
| test_acc_suggest.py | 7 | 7 |  |
| test_acc_tolerance.py | 9 | 9 |  |
| test_acc_versions.py | 16 | 16 |  |
| test_acc_worker.py | 5 | 5 |  |

Host copies from commit `84f3594ed95f`: 18 hidden test files.

Retired on purpose (not counted): `tests/test_acc_file.py::test_corrections_and_cancellations_are_not_supported_yet`

Failing hidden tests, by name:
- `tests/test_acc_late.py::test_a_new_break_after_sign_off_lifts_it_and_is_late` (fail)
- `tests/test_acc_late.py::test_a_pair_that_changes_basis_lifts_the_sign_off_without_late_breaks` (fail)
- `tests/test_acc_late.py::test_a_reopened_break_is_late` (fail)
- `tests/test_acc_late.py::test_breaks_of_a_day_never_signed_off_are_not_late` (fail)
- `tests/test_acc_late.py::test_the_day_is_signed_off_again_and_the_break_stays_late` (fail)

Newly passing: 10. No regressions.
