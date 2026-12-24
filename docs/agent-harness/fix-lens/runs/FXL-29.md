# FXL-29: evidence

Patch: `FXL-29.patch` (`git format-patch 0c9eed9..334dbc9` of the trusted repo).
```
334dbc9 FXL-29 Validate framed FIX messages against their definitions
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 21 | 180622 | 9980 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 16 | 167048 | 7641 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 4 | 13218 | 67207 | 0.0427 |
| scribe | deepseek-flash | deepseek | 1 | 45 | 71451 | 22687 | 0.0351 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 67100 | 5002 | 0.0000 |

Claude on the review(s): **$0.6422**.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/analyse.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 14; lint True; pass_to_pass True
- Mutation (stryker): killed 112, survived 6, timeout 1, no tests 0, unrun 0, static (not measured) 7; incomplete: False; error: None
- Survivors (up to 12):
- src/validate.js:87 `if (visited.has(id)) continue;` -> `false` ACs ['AC1', 'AC2', 'AC6', 'AC9']
- src/validate.js:88 `visited.add(id);` -> `;` ACs ['AC1', 'AC2', 'AC6', 'AC9']
- src/validate.js:100 `if (cached) return cached;` -> `false` ACs ['AC0', 'AC1', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC9']
- src/validate.js:134 `const beginString = fields.find(field => field.tag === 8)?.value;` -> `fields.find(field => field.tag === 8).value` ACs ['AC0', 'AC1', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/validate.js:134 `const beginString = fields.find(field => field.tag === 8)?.value;` -> `true` ACs ['AC0', 'AC1', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/validate.js:138 `const msgType = fields.find(field => field.tag === 35)?.value;` -> `fields.find(field => field.tag === 35).value` ACs ['AC0', 'AC1', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC9']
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
Hidden acceptance suite on trusted main `334dbc9e8b`: **343/357** pass.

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
| acc-headless.test.js | 3 | 10 |  |
| acc-leftout.test.js | 0 | 16 |  |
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

Hidden files expected to pass in full once FXL-29 has landed:
- `acc-findings.test.js`: 40 of 40 pass, met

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
- `test/acc-headless.test.js > MsgType may be the first thing on the line` (fail)
- `test/acc-headless.test.js > each of the four delimiter forms, with and without the last delimiter, with text before and spaces after` (fail)
- `test/acc-headless.test.js > headless lines count towards the limit of 10,000 messages` (fail)
- `test/acc-headless.test.js > messages are numbered in the order of the log, headless lines included` (fail)
- `test/acc-headless.test.js > one character of 8=FIX damaged` (fail)
- `test/acc-headless.test.js > the candidate is the whole line and has no fields` (fail)
- `test/acc-headless.test.js > the fixture of FL-12: the order without BeginString is the second message, malformed` (fail)
- `test/acc-leftout.test.js > 10,000 reports, one in four left out, in under 1 second` (fail)
- `test/acc-leftout.test.js > FIX 4.2: fills and corrections by ExecTransType and ExecType` (fail)
- `test/acc-leftout.test.js > a correction that is left out changes nothing, is counted, and is not unmatched` (fail)
- `test/acc-leftout.test.js > a fill with LastPx +100 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx - is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx -. is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx . is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 0b11 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 0o17 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 0x10 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 1,000 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 1.2.3 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 10- is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 1E3 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 1_000 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 1e3 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx Infinity is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx NaN is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx abc is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx ١٠ is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastQty +100 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty - is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty -. is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty . is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 0b11 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 0o17 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 0x10 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 1,000 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 1.2.3 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 10- is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 1E3 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 1_000 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 1e3 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty Infinity is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty NaN is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty abc is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty ١٠ is left out and counted` (fail)
- `test/acc-leftout.test.js > a left-out correction that names no execution in the log is unmatched as well, and makes no execution` (fail)
- `test/acc-leftout.test.js > a left-out fill is not remembered: a cancel that names it is unmatched` (fail)
- `test/acc-leftout.test.js > a left-out report sent again is counted each time` (fail)
- `test/acc-leftout.test.js > a message of an unsupported version is not counted` (fail)
- `test/acc-leftout.test.js > a trade cancel is never left out, whatever its LastQty and LastPx` (fail)
- `test/acc-leftout.test.js > a value with spaces round it is not a number` (fail)
- `test/acc-leftout.test.js > an OrderQty that is not a plain decimal adds nothing and is not counted as left out` (fail)
- `test/acc-leftout.test.js > an empty or missing LastPx gives a fill without a price, not a left-out one` (fail)
- `test/acc-leftout.test.js > an empty or missing LastQty, a zero and a negative one make no execution and are not counted as left out` (fail)
- `test/acc-leftout.test.js > only fills and corrections are counted: other reports and other messages are not` (fail)
- `test/acc-leftout.test.js > plain decimal forms still count: a trailing point, a leading point, leading zeros, a negative price` (fail)
- `test/acc-leftout.test.js > the count follows the messages shown, like the rest of the summary` (fail)
- `test/acc-leftout.test.js > the result of tradeSummary keeps its two keys, and the count is a whole number` (fail)
- `test/acc-values.test.js > char and Boolean` (fail)
- `test/acc-values.test.js > no row is left out of the tests above` (fail)

Newly passing: 39. No regressions.
