# RCD-9: evidence

Patch: `RCD-9.patch` (`git format-patch 706352b..7137a02` of the trusted repo).
```
7137a02 RCD-9: read the breaks
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | deepseek-v4.1-flash-1017 | alibaba-token-plan | 1 | 47 | 91413 | 36878 | 0.0000 |
| planner | qwen3.7-plus | alibaba-token-plan | 1 | 20 | 106584 | 5751 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 13 | 154921 | 37108 | 0.0491 |
| scribe | deepseek-flash | deepseek | 1 | 35 | 37450 | 15669 | 0.0201 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 28928 | 3201 | 0.0000 |

Claude on the review(s): **$0.7438**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-02 06:40 +0100: 2 calls, $0.86 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 1 calls, $0.74

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 01:05:35 |  |
| gates run 1 | 01:33:47 | 820 s (mutation 598 s) |
| review run 1 | 01:38:04 | 251 s |
| approval | 01:38:04 |  |
| scribe done | 01:41:27 |  |

Before the first gates run (triage, plan, implementation): 873 s. Whole ticket: 2152 s.

## Tier, gates, mutation
- Tier: **high** (the diff changes 734 lines (limit 500)); refuter skipped: False
- Gates: passed **True**; valid tests 18; lint True; pass_to_pass True
- Mutation (mutmut): killed 14, survived 1, timeout 215, no tests 6, unrun None; incomplete: False; error: None
- Survivors (up to 12):
- src/recondesk/api/breaks.py:134 `raise _invalid("state", "state must be 'OPEN' or 'CLOSED'.")` -> `raise _invalid("state", None)` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- Host copies the review read: commit `229d242ddfc1`, design sha256 `4909c66b1558`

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
Hidden acceptance suite on trusted main `7137a02a3c`: **181/184** pass.

| file | passed | total | note |
|---|---|---|---|
| test_acc_accounts.py | 22 | 22 |  |
| test_acc_breaks.py | 16 | 16 |  |
| test_acc_days.py | 14 | 14 |  |
| test_acc_file.py | 70 | 70 |  |
| test_acc_health.py | 6 | 6 |  |
| test_acc_kit.py | 1 | 1 |  |
| test_acc_load.py | 27 | 27 |  |
| test_acc_openapi.py | 0 | 3 |  |
| test_acc_read.py | 20 | 20 |  |
| test_acc_worker.py | 5 | 5 |  |

Hidden files expected to pass in full once RCD-9 has landed:
- `test_acc_breaks.py`: 16 of 16 pass, met

Host copies from commit `229d242ddfc1`: 10 hidden test files.

Failing hidden tests, by name:
- `tests/test_acc_openapi.py::test_the_default_document_pages_are_off` (fail)
- `tests/test_acc_openapi.py::test_the_document_is_behind_the_accounts` (fail)
- `tests/test_acc_openapi.py::test_the_document_names_exactly_the_routes_of_the_product` (fail)

Newly passing: 16. No regressions.
