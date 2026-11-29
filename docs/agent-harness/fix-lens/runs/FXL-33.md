# FXL-33: evidence

Patch: `FXL-33.patch` (`git format-patch 004c0e6..5aedeac` of the trusted repo).
```
5aedeac FXL-33: Accept a single space in uncoded char fields
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 15 | 121204 | 2721 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 10 | 85143 | 3121 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 6 | 13853 | 4922 | 0.0052 |
| scribe | deepseek-flash | deepseek | 1 | 33 | 32295 | 15630 | 0.0185 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 27494 | 1330 | 0.0000 |

Claude on the review(s): **$0.9971**.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/validate.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 1; lint True; pass_to_pass True
- Mutation (stryker): killed 2, survived 0, timeout 0, no tests 0, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
none
- Host copies the review read: commit `bd2c9a7e28f4`, design sha256 `5a8b2a0fa2af`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 72] src/validate.js:48 The corrected `char` check `/^.$/u` still rejects some single code points. Without the `s` flag, `.` does not match U+2028 or U+2029 (or LF and CR). The old reg

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `5aedeac27d`: **424/361** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 4 | 4 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-decode.test.js | 5 | 5 |  |
| acc-delimiters.test.js | 14 | 14 |  |
| acc-dictionary.test.js | 5 | 5 |  |
| acc-events.test.js | 11 | 11 |  |
| acc-executions.test.js | 15 | 15 |  |
| acc-filters.test.js | 8 | 8 |  |
| acc-findings-page.test.js | 21 | 21 |  |
| acc-findings.test.js | 40 | 9 |  |
| acc-framing-rules.test.js | 10 | 10 |  |
| acc-framing.test.js | 8 | 8 |  |
| acc-headless.test.js | 10 | 10 |  |
| acc-leftout-cancelled.test.js | 2 | 4 |  |
| acc-leftout.test.js | 50 | 16 |  |
| acc-limits.test.js | 4 | 4 |  |
| acc-order-story.test.js | 12 | 12 |  |
| acc-orders.test.js | 10 | 10 |  |
| acc-page.test.js | 5 | 5 |  |
| acc-pager.test.js | 24 | 24 |  |
| acc-paging.test.js | 14 | 14 |  |
| acc-parties.test.js | 17 | 17 |  |
| acc-performance.test.js | 2 | 2 |  |
| acc-pick.test.js | 11 | 11 |  |
| acc-presentation.test.js | 21 | 21 |  |
| acc-restart.test.js | 11 | 11 |  |
| acc-single-byte.test.js | 9 | 9 |  |
| acc-structure.test.js | 11 | 11 |  |
| acc-summary.test.js | 18 | 18 |  |
| acc-timeline.test.js | 14 | 14 |  |
| acc-trades.test.js | 14 | 14 |  |
| acc-values.test.js | 15 | 15 |  |

Host copies from commit `bd2c9a7e28f4`: 32 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-check.test.js > bad tags`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-timeline.test.js > event keys`

Failing hidden tests, by name:
- `test/acc-leftout-cancelled.test.js > FIX 4.2: a correction that names a left-out correction of a cancelled fill makes no fill` (fail)
- `test/acc-leftout-cancelled.test.js > a cancel that names a left-out correction of a cancelled fill is not unmatched (LastPx)` (fail)
- `test/acc-leftout-cancelled.test.js > a cancel that names a left-out correction of a cancelled fill is not unmatched (LastQty)` (fail)
- `test/acc-leftout-cancelled.test.js > a cancel that names a left-out correction of a cancelled fill is not unmatched (both)` (fail)
- `test/acc-leftout-cancelled.test.js > a correction that names a left-out correction of a cancelled fill makes no fill and is not unmatched` (fail)

Newly passing: 4. No regressions.
