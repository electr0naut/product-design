# RCD-10: evidence

Patch: `RCD-10.patch` (`git format-patch 7137a02..6e4e344` of the trusted repo).
```
6e4e344 RCD-10: the API document, the source checks and the access log
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | deepseek-v4.1-flash-1017 | alibaba-token-plan | 1 | 41 | 101110 | 40312 | 0.0000 |
| planner | qwen3.7-plus | alibaba-token-plan | 1 | 17 | 95759 | 6838 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 11 | 126039 | 69746 | 0.0630 |
| scribe | deepseek-flash | deepseek | 1 | 34 | 56234 | 15610 | 0.0237 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 31548 | 3561 | 0.0000 |

Claude on the review(s): **$1.1542**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-02 06:40 +0100: 4 calls, $2.01 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 2 calls, $1.15

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 01:41:27 |  |
| gates run 1 | 02:14:27 | 1161 s (mutation 1101 s) |
| review run 1 | 02:22:13 | 461 s |
| approval | 02:22:13 |  |
| scribe done | 02:26:22 |  |

Before the first gates run (triage, plan, implementation): 820 s. Whole ticket: 2695 s.

## Tier, gates, mutation
- Tier: **standard** (no high- or low-risk signal); refuter skipped: False
- Gates: passed **True**; valid tests 8; lint True; pass_to_pass True
- Mutation (mutmut): killed 104, survived 1, timeout 44, no tests 0, unrun None; incomplete: False; error: None
- Survivors (up to 12):
- src/recondesk/app.py:167 `title="Recon Desk",` -> `title="RECON DESK",` ACs ['AC1', 'AC2', 'AC4', 'AC5']
- Host copies the review read: commit `229d242ddfc1`, design sha256 `4909c66b1558`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 60] src/recondesk/app.py:231 The changed files are not ruff-format clean. src/recondesk/app.py, tests/test_static.py, tests/test_openapi.py and tests/test_access_log.py all end without a fi

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `6e4e344f24`: **184/184** pass.

| file | passed | total | note |
|---|---|---|---|
| test_acc_accounts.py | 22 | 22 |  |
| test_acc_breaks.py | 16 | 16 |  |
| test_acc_days.py | 14 | 14 |  |
| test_acc_file.py | 70 | 70 |  |
| test_acc_health.py | 6 | 6 |  |
| test_acc_kit.py | 1 | 1 |  |
| test_acc_load.py | 27 | 27 |  |
| test_acc_openapi.py | 3 | 3 |  |
| test_acc_read.py | 20 | 20 |  |
| test_acc_worker.py | 5 | 5 |  |

Hidden files expected to pass in full once RCD-10 has landed:
- `test_acc_openapi.py`: 3 of 3 pass, met

Host copies from commit `229d242ddfc1`: 10 hidden test files.

Failing hidden tests, by name:
- none

Newly passing: 3. No regressions.
