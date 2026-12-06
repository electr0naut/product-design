# FXL-41: evidence

Patch: `FXL-41.patch` (`git format-patch 972bfc7..2c02db3` of the trusted repo).
```
2c02db3 FXL-41 Match resend requests to timeline answers
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 17 | 145465 | 7276 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 13 | 126292 | 6940 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 6 | 41901 | 56046 | 0.0406 |
| scribe | deepseek-flash | deepseek | 1 | 52 | 58255 | 37081 | 0.0416 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 9 | 33546 | 5227 | 0.0000 |

Claude on the review(s): **$1.0214**.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/timeline.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 16; lint True; pass_to_pass True
- Mutation (stryker): killed 192, survived 19, timeout 1, no tests 0, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/timeline.js:20 `runs.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);` -> `a <= b` ACs ['AC0', 'AC1', 'AC3', 'AC4', 'AC9']
- src/timeline.js:20 `runs.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);` -> `true` ACs ['AC0', 'AC1', 'AC3', 'AC9']
- src/timeline.js:20 `runs.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);` -> `false` ACs ['AC0', 'AC1', 'AC3', 'AC9']
- src/timeline.js:20 `runs.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);` -> `a >= b` ACs ['AC0', 'AC1', 'AC3', 'AC9']
- src/timeline.js:20 `runs.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);` -> `a <= b` ACs ['AC0', 'AC1', 'AC3', 'AC9']
- src/timeline.js:25 `else if (to > last[1]) last[1] = to;` -> `true` ACs ['AC0', 'AC1', 'AC3', 'AC4', 'AC9']
- src/timeline.js:25 `else if (to > last[1]) last[1] = to;` -> `to >= last[1]` ACs ['AC0', 'AC1', 'AC3', 'AC4', 'AC9']
- src/timeline.js:36 `while (i < cuts.length && cuts[i][0] <= to) {` -> `true` ACs ['AC0', 'AC1', 'AC10', 'AC11', 'AC3', 'AC4', 'AC8', 'AC9']
- src/timeline.js:42 `if (end >= to) break;` -> `false` ACs ['AC0', 'AC1', 'AC10', 'AC11', 'AC3', 'AC4', 'AC8', 'AC9']
- src/timeline.js:42 `if (end >= to) break;` -> `end > to` ACs ['AC0', 'AC1', 'AC10', 'AC11', 'AC3', 'AC4', 'AC8', 'AC9']
- src/timeline.js:51 `if (begin === null || begin <= 0n || end === null || (end > 0n && end ` -> `false` ACs ['AC0', 'AC1', 'AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:56 `const to = latest ? (opposite.highest > begin ? opposite.highest : beg` -> `opposite.highest >= begin` ACs ['AC5', 'AC6']
- Host copies the review read: commit `8ad1e6e47530`, design sha256 `d3b13e1f5f06`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [high, conf 85] src/timeline.js:135 Answer matching is placed inside the `if (seq !== null)` sequence block, but `seq` is null for any message the repeat tracking links to an earlier identical fra

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `2c02db3185`: **526/543** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-decode.test.js | 5 | 5 |  |
| acc-delimiters.test.js | 14 | 14 |  |
| acc-dictionary.test.js | 5 | 5 |  |
| acc-events.test.js | 10 | 10 |  |
| acc-executions.test.js | 15 | 15 |  |
| acc-filters.test.js | 8 | 8 |  |
| acc-findings-page.test.js | 21 | 21 |  |
| acc-findings.test.js | 39 | 39 |  |
| acc-framing-rules.test.js | 10 | 10 |  |
| acc-framing.test.js | 8 | 8 |  |
| acc-group-findings.test.js | 13 | 13 |  |
| acc-groups-page.test.js | 10 | 10 |  |
| acc-groups.test.js | 24 | 24 |  |
| acc-headless.test.js | 10 | 10 |  |
| acc-leftout-cancelled.test.js | 7 | 7 |  |
| acc-leftout.test.js | 50 | 50 |  |
| acc-limits.test.js | 4 | 4 |  |
| acc-order-story.test.js | 12 | 12 |  |
| acc-orders.test.js | 10 | 10 |  |
| acc-page.test.js | 5 | 5 |  |
| acc-pager.test.js | 22 | 24 |  |
| acc-paging.test.js | 14 | 14 |  |
| acc-parties.test.js | 17 | 17 |  |
| acc-performance.test.js | 2 | 2 |  |
| acc-pick.test.js | 11 | 11 |  |
| acc-presentation.test.js | 21 | 21 |  |
| acc-repeats.test.js | 16 | 16 |  |
| acc-resend.test.js | 13 | 13 |  |
| acc-restart.test.js | 6 | 6 |  |
| acc-sequence.test.js | 15 | 15 |  |
| acc-sessions-page.test.js | 2 | 16 |  |
| acc-sessions.test.js | 16 | 16 |  |
| acc-single-byte.test.js | 9 | 9 |  |
| acc-structure.test.js | 11 | 11 |  |
| acc-summary.test.js | 18 | 18 |  |
| acc-timeline.test.js | 13 | 13 |  |
| acc-trades.test.js | 13 | 14 |  |
| acc-values.test.js | 15 | 15 |  |

Hidden files expected to pass in full once FXL-41 has landed:
- `acc-resend.test.js`: 13 of 13 pass, met

Host copies from commit `8ad1e6e47530`: 40 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-pager.test.js > the two pagers: in #summary after the filters and before the sessions panel, last in #decode after the cards` (fail)
- `test/acc-pager.test.js > with an order selected the pages run over its messages; the banner and the sessions panel are the same on every page` (fail)
- `test/acc-sessions-page.test.js > applyFilters keeps the messages of the chosen session, together with the other filters` (fail)
- `test/acc-sessions-page.test.js > main.js: choosing a session narrows the log; Clear filters, the switch and Decode each bring it back` (fail)
- `test/acc-sessions-page.test.js > main.js: the switch reads the pair the other way and back, and Decode forgets the choice` (fail)
- `test/acc-sessions-page.test.js > pressing a session asks for the session filter; pressing the chosen one clears it` (fail)
- `test/acc-sessions-page.test.js > styles.css styles the panel and the chosen row` (fail)
- `test/acc-sessions-page.test.js > the card of a repeat says which message it repeats, right under its head` (fail)
- `test/acc-sessions-page.test.js > the first cell: a button with the two ends, then the version` (fail)
- `test/acc-sessions-page.test.js > the order banner reads its state from the messages that are not repeats (FL-11)` (fail)
- `test/acc-sessions-page.test.js > the rule of a pair: its text and a button for the other rule; none for a pair with one shape` (fail)
- `test/acc-sessions-page.test.js > the sessions panel is the last element of #summary: a table with one row per session` (fail)
- `test/acc-sessions-page.test.js > timeline: SequenceTooLow is drawn like a gap, Resent like a session event, and a repeat says what it repeats` (fail)
- `test/acc-sessions-page.test.js > values from the log never reach a class or markup in the panel` (fail)
- `test/acc-sessions-page.test.js > with a session chosen the log is narrowed to it, and the panel still shows the whole log` (fail)
- `test/acc-sessions-page.test.js > with more than one page the pager stands between the filters and the sessions panel` (fail)
- `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters, then the sessions` (fail)

Newly passing: 13. No regressions.
