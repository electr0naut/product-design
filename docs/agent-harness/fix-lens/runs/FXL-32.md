# FXL-32: evidence

Patch: `FXL-32.patch` (`git format-patch a31e0a7..004c0e6` of the trusted repo).
```
004c0e6 FXL-32 Show and filter FIX validation findings
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 28 | 220938 | 11523 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 15 | 133708 | 7089 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 15 | 68530 | 72916 | 0.0561 |
| scribe | deepseek-flash | deepseek | 1 | 28 | 40444 | 16107 | 0.0200 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 38836 | 4543 | 0.0000 |

Claude on the review(s): **$0.6842**.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/filters.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 17; lint True; pass_to_pass True
- Mutation (stryker): killed 115, survived 2, timeout 0, no tests 0, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/filters.js:50 `if (account == null && activeParties.length === 0 && !findingsOnly) re` -> `false` ACs ['AC0', 'AC10', 'AC11', 'AC12', 'AC5', 'AC6', 'AC7', 'AC8']
- src/render.js:114 `checkbox.addEventListener('change', () => handlers?.setFilter?.('findi` -> `handlers?.setFilter('findings', checkbox.checked ?` ACs ['AC10', 'AC9']
- Host copies the review read: commit `0ba188e70a46`, design sha256 `5a8b2a0fa2af`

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
Hidden acceptance suite on trusted main `004c0e6482`: **420/357** pass.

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
| acc-values.test.js | 13 | 15 |  |

Hidden files expected to pass in full once FXL-32 has landed:
- `acc-findings-page.test.js`: 21 of 21 pass, met

Host copies from commit `0ba188e70a46`: 31 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-check.test.js > bad tags`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-timeline.test.js > event keys`

Failing hidden tests, by name:
- `test/acc-values.test.js > char and Boolean` (fail)
- `test/acc-values.test.js > no row is left out of the tests above` (fail)

Newly passing: 20. No regressions.
