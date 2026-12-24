# RCD-18: evidence

Patch: `RCD-18.patch` (`git format-patch 135a760..a753687` of the trusted repo).
```
a753687 RCD-18: Invalidate sign-offs for material late data
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 22 | 194012 | 9403 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 13 | 133997 | 5616 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 11 | 157001 | 38884 | 0.0493 |
| scribe | deepseek-flash | deepseek | 1 | 29 | 30779 | 15609 | 0.0180 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 27444 | 2403 | 0.0000 |

Claude on the review(s): **$0.8861**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-06 06:00 +0100: 1 calls, $0.89 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 1 calls, $0.89

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 00:00:39 |  |
| gates run 1 | 00:56:59 | 2341 s (mutation 2168 s) |
| review run 1 | 01:00:36 | 211 s |
| approval | 01:00:36 |  |
| scribe done | 01:08:20 |  |

Before the first gates run (triage, plan, implementation): 1039 s. Whole ticket: 4061 s.

## Tier, gates, mutation
- Tier: **high** (src/recondesk/migrations/0012_late.sql matches high-risk glob */migrations/*); refuter skipped: False
- Gates: passed **True**; valid tests 8; lint True; pass_to_pass True
- Mutation (mutmut): killed 3, survived 0, timeout 0, no tests 0, unrun None; incomplete: True; error: None
- Survivors (up to 12):
none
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
Hidden acceptance suite on trusted main `a753687f99`: **254/254** pass.

| file | passed | total | note |
|---|---|---|---|
| test_acc_accounts.py | 22 | 22 |  |
| test_acc_breaks.py | 16 | 16 |  |
| test_acc_days.py | 14 | 14 |  |
| test_acc_file.py | 69 | 69 |  |
| test_acc_health.py | 6 | 6 |  |
| test_acc_held.py | 10 | 10 |  |
| test_acc_kit.py | 1 | 1 |  |
| test_acc_late.py | 7 | 7 |  |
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
- none

Newly passing: 5. No regressions.
