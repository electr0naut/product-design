# FXL-31: evidence

Patch: `FXL-31.patch` (`git format-patch 2d57722..a31e0a7` of the trusted repo).
```
a31e0a7 FXL-31 Require plain decimals in trading summaries
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 16 | 144664 | 7442 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 13 | 123114 | 6281 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 9 | 8679 | 70029 | 0.0446 |
| scribe | deepseek-flash | deepseek | 1 | 34 | 43591 | 17683 | 0.0228 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 67728 | 5452 | 0.0000 |

Claude on the review(s): **$0.9718**.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/summary.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 16; lint True; pass_to_pass True
- Mutation (stryker): killed 65, survived 2, timeout 0, no tests 0, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/summary.js:98 `if (kind === 'TradeCancel' || leftOut) continue;` -> `false` ACs ['AC11', 'AC7', 'AC8']
- src/summary.js:98 `if (kind === 'TradeCancel' || leftOut) continue;` -> `""` ACs ['AC11', 'AC7', 'AC8']
- Host copies the review read: commit `0ba188e70a46`, design sha256 `5a8b2a0fa2af`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 85] src/summary.js:77 A left-out TradeCorrect that names a cancelled execution hits `if (leftOut) continue;` before the `!execution.active` branch, so its own key is never mapped to 

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `a31e0a7812`: **400/357** pass.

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
| acc-findings-page.test.js | 1 | 21 |  |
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

Hidden files expected to pass in full once FXL-31 has landed:
- `acc-leftout.test.js`: 50 of 50 pass, met

Host copies from commit `0ba188e70a46`: 31 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-check.test.js > bad tags`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-timeline.test.js > event keys`

Failing hidden tests, by name:
- `test/acc-findings-page.test.js > a card with findings lists them between its head and its field table, one item each, in order` (fail)
- `test/acc-findings-page.test.js > a card without findings is as before: no list and no marked row` (fail)
- `test/acc-findings-page.test.js > a log with no message that has a finding: the filter gives the no-match text, not an error` (fail)
- `test/acc-findings-page.test.js > a message decoded without findings (no findings key) draws as one with none` (fail)
- `test/acc-findings-page.test.js > applyFilters: findings true keeps only the messages with a finding` (fail)
- `test/acc-findings-page.test.js > applyFilters: the account filter brings the whole order, the findings filter then keeps only its messages with a finding` (fail)
- `test/acc-findings-page.test.js > changing the box calls setFilter with findings and true, or null` (fail)
- `test/acc-findings-page.test.js > main.js: Clear filters and Decode both clear the findings filter` (fail)
- `test/acc-findings-page.test.js > main.js: ticking the box goes back to page 1` (fail)
- `test/acc-findings-page.test.js > main.js: ticking the box narrows the log, the box stays ticked, unticking brings every message back` (fail)
- `test/acc-findings-page.test.js > no note when nothing is left out, and the note follows the messages shown` (fail)
- `test/acc-findings-page.test.js > the filter panel: the five filters, then the findings checkbox with its text` (fail)
- `test/acc-findings-page.test.js > the findings filter and a picked order narrow together` (fail)
- `test/acc-findings-page.test.js > the left-out note stands after the other notes of the trading summary` (fail)
- `test/acc-findings-page.test.js > the note with several left out, with an unmatched note, and with no row at all` (fail)
- `test/acc-findings-page.test.js > the number is written the same for none, one and many` (fail)
- `test/acc-findings-page.test.js > the row of each field that a finding points to is marked, and no other` (fail)
- `test/acc-findings-page.test.js > the summary strip ends with the number of messages with findings, and it is not a .stat` (fail)
- `test/acc-findings-page.test.js > when the log is narrowed the number counts the messages shown` (fail)
- `test/acc-findings-page.test.js > with the findings filter set: the box is ticked, the log is narrowed and Clear filters is offered` (fail)
- `test/acc-values.test.js > char and Boolean` (fail)
- `test/acc-values.test.js > no row is left out of the tests above` (fail)

Newly passing: 50. No regressions.
