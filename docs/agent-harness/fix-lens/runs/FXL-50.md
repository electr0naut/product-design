# FXL-50: evidence

Patch: `FXL-50.patch` (`git format-patch 002ea2d..ed0a2e6` of the trusted repo).
```
ed0a2e6 FXL-50 Describe FIX timeline rejects
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 15 | 174392 | 7210 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 14 | 145018 | 6657 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 20 | 368838 | 51628 | 0.0999 |
| scribe | deepseek-flash | deepseek | 1 | 49 | 63815 | 24465 | 0.0340 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 31213 | 3745 | 0.0000 |

Claude on the review(s): **$0.8815**.

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 18:22:33 |  |
| gates run 1 | 18:35:45 | 48 s (mutation 24 s) |
| review run 1 | 18:41:39 | 348 s |
| approval | 18:41:39 |  |
| scribe done | 18:47:58 |  |

Before the first gates run (triage, plan, implementation): 745 s. Whole ticket: 1525 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/timeline.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 21; lint True; pass_to_pass True
- Mutation (stryker): killed 78, survived 5, timeout 0, no tests 0, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/timeline.js:37 `const name = number === null ? null : lookup(version, number)?.name;` -> `false` ACs ['AC0', 'AC6', 'AC7', 'AC8']
- src/timeline.js:305 `if (repeats === null && seq !== null && !stream.carried.has(seq)) {` -> `true` ACs ['AC0', 'AC1', 'AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:305 `if (repeats === null && seq !== null && !stream.carried.has(seq)) {` -> `repeats === null || seq !== null` ACs ['AC0', 'AC1', 'AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:305 `if (repeats === null && seq !== null && !stream.carried.has(seq)) {` -> `true` ACs ['AC0', 'AC1', 'AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:305 `if (repeats === null && seq !== null && !stream.carried.has(seq)) {` -> `true` ACs ['AC0', 'AC1', 'AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- Host copies the review read: commit `e2ea69fd6007`, design sha256 `9fefa3b81067`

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
Hidden acceptance suite on trusted main `ed0a2e6ea8`: **699/710** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-core-facts.test.js | 13 | 13 |  |
| acc-decode.test.js | 5 | 5 |  |
| acc-delimited.test.js | 19 | 19 |  |
| acc-delimiters.test.js | 14 | 14 |  |
| acc-dictionary.test.js | 5 | 5 |  |
| acc-events.test.js | 10 | 10 |  |
| acc-executions.test.js | 15 | 15 |  |
| acc-facts.test.js | 18 | 18 |  |
| acc-filters.test.js | 8 | 8 |  |
| acc-findings-page.test.js | 21 | 21 |  |
| acc-findings.test.js | 39 | 39 |  |
| acc-framing-rules.test.js | 10 | 10 |  |
| acc-framing.test.js | 8 | 8 |  |
| acc-group-findings.test.js | 13 | 13 |  |
| acc-groups-page.test.js | 10 | 10 |  |
| acc-groups.test.js | 24 | 24 |  |
| acc-headless.test.js | 10 | 10 |  |
| acc-heartbeats.test.js | 39 | 39 |  |
| acc-leftout-cancelled.test.js | 7 | 7 |  |
| acc-leftout.test.js | 50 | 50 |  |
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
| acc-reader-page.test.js | 20 | 20 |  |
| acc-readers.test.js | 12 | 12 |  |
| acc-rejects.test.js | 13 | 13 |  |
| acc-repeats.test.js | 16 | 16 |  |
| acc-resend-early.test.js | 2 | 3 |  |
| acc-resend.test.js | 13 | 13 |  |
| acc-restart.test.js | 6 | 6 |  |
| acc-sequence.test.js | 15 | 15 |  |
| acc-session-end.test.js | 19 | 19 |  |
| acc-sessions-page.test.js | 15 | 16 |  |
| acc-sessions-step4-page.test.js | 2 | 11 |  |
| acc-sessions.test.js | 16 | 16 |  |
| acc-single-byte.test.js | 9 | 9 |  |
| acc-structure.test.js | 11 | 11 |  |
| acc-summary.test.js | 18 | 18 |  |
| acc-timeline.test.js | 13 | 13 |  |
| acc-trades.test.js | 14 | 14 |  |
| acc-values.test.js | 15 | 15 |  |

Hidden files expected to pass in full once FXL-50 has landed:
- `acc-rejects.test.js`: 13 of 13 pass, met

Host copies from commit `e2ea69fd6007`: 50 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-resend-early.test.js > 999999 means to the latest on FIX.4.0 and FIX.4.1, as on FIX.4.2` (fail)
- `test/acc-sessions-page.test.js > the sessions panel is the last element of #summary: a table with one row per session` (fail)
- `test/acc-sessions-step4-page.test.js > a clean end is the word clean, after the button and the version; no clean end, no word` (fail)
- `test/acc-sessions-step4-page.test.js > a session with a note has it after the table: the button's text, a colon and the note` (fail)
- `test/acc-sessions-step4-page.test.js > main.js: pasting a log with a silence and no Logouts shows the warning, the count and no clean end` (fail)
- `test/acc-sessions-step4-page.test.js > notes stand in session order, before the rule of the pair` (fail)
- `test/acc-sessions-step4-page.test.js > styles.css: the warn badge uses the warning colours it already has, and no new colour comes in` (fail)
- `test/acc-sessions-step4-page.test.js > the notes and the clean end are those of the whole log, whatever is filtered or chosen` (fail)
- `test/acc-sessions-step4-page.test.js > values from the log never reach markup or a class` (fail)
- `test/acc-sessions-step4-page.test.js > warn follows the event, not its text: a TestRequest is warned only by the exact detail` (fail)
- `test/acc-sessions-step4-page.test.js > warn: a late heartbeat, a restart without a Logout and a TestRequest nobody answered` (fail)

Newly passing: 12. **REGRESSIONS (passed before, not now): `test/acc-sessions-page.test.js > the sessions panel is the last element of #summary: a table with one row per session`**

**The queue holds** (hidden regression). Nothing after FXL-50 starts until a `release` decision for FXL-50 (or for a `hold before` card).
