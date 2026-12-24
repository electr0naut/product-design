# FXL-60: evidence

Patch: `FXL-60.patch` (`git format-patch ce931f1..2f613d8` of the trusted repo).
```
2f613d8 FXL-60 fix 1: draw span.answer only on a message's own timeline row
b21b983 FXL-60: put the order book on the page
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | deepseek-v4.1-flash-1017 | alibaba-token-plan | 2 | 108 | 252534 | 97914 | 0.0000 |
| planner | qwen3.7-plus | alibaba-token-plan | 1 | 20 | 149176 | 11559 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 26 | 275573 | 64552 | 0.0859 |
| scribe | deepseek-flash | deepseek | 1 | 59 | 74179 | 26037 | 0.0400 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 10 | 73576 | 5992 | 0.0000 |

Claude on the review(s): **$7.1349**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-01 15:40 +0100: 7 calls, $8.29 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 6 calls, $7.13

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 09:54:41 |  |
| gates run 1 | 10:15:44 | 148 s (mutation 106 s) |
| review run 1 | 10:18:49 | 180 s |
| gates run 2 | 10:26:16 | 155 s (mutation 111 s) |
| review run 2 | 10:34:04 | 461 s |
| approval | 10:34:04 |  |
| scribe done | 10:38:27 |  |

Before the first gates run (triage, plan, implementation): 1115 s. Whole ticket: 2625 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/page.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 21; lint True; pass_to_pass True
- Mutation (stryker): killed 193, survived 44, timeout 0, no tests 4, unrun 0, static (not measured) 9; incomplete: False; error: None
- Survivors (up to 12):
- src/main.js:24 `const view = { orderId: null, orderMessage: null, filters: {}, page: 1` -> `{}` ACs ['AC7']
- src/render.js:210 `const quantity = filled == null ? null : parse(filled);` -> `false` ACs ['AC0', 'AC1', 'AC10', 'AC2', 'AC4']
- src/render.js:225 `if (entry?.state) add(story, 'span', 'order-state', orderStateText(ent` -> `entry.state` ACs ['AC0', 'AC1', 'AC10', 'AC2', 'AC4', 'AC7']
- src/render.js:242 `if (present(entry.ended)) parts.push(entry.ended);` -> `;` ACs ['AC1']
- src/render.js:235 `const quantity = filled == null ? null : parse(filled);` -> `false` ACs ['AC0', 'AC1', 'AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/render.js:242 `if (present(entry.ended)) parts.push(entry.ended);` -> `false` ACs ['AC0', 'AC1', 'AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/render.js:256 `[add(pager, 'button', 'page-first', 'First'), 1, page === 1],` -> `""` ACs ['AC6', 'AC7']
- src/render.js:256 `[add(pager, 'button', 'page-first', 'First'), 1, page === 1],` -> `""` ACs ['AC6', 'AC7']
- src/render.js:256 `[add(pager, 'button', 'page-first', 'First'), 1, page === 1],` -> `true` ACs ['AC6', 'AC7']
- src/render.js:243 `return parts.join(' · ');` -> `""` ACs ['AC0', 'AC1', 'AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/render.js:248 `return record?.order ? orderTerms([record.order]) : '';` -> `record.order` ACs ['AC0', 'AC1', 'AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/render.js:256 `[add(pager, 'button', 'page-first', 'First'), 1, page === 1],` -> `false` ACs ['AC6', 'AC7']
- Host copies the review read: commit `556da39c8ac7`, design sha256 `852500cd52c6`

## Reviews that led to a fix pass
### review 1 (cost $3.7039, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': []})
- F1 [high, conf 97] src/render.js:337 renderTimeline looks up the answer by event.number alone, so every timeline row for that message gets the answer treatment. That includes the extra rows timeline.js adds under the same number before t
- F1: proven=True (AssertionError: assertion failed) test `test/render-answer-row.test.js > test_render_answer_only_on_the_message_own_timeline_row`


## Findings and proofs (final review)
Findings:
- F1 [medium, conf 65] styles.css:351 The new `.order-table` rules copy the trade table, not the session table. Cells are right-aligned with `.35rem .6rem` padding, headers are muted with no `var(--
- F2 [medium, conf 50] src/render.js:248 The list's Terms cell is built from the `entry.terms` record without the banner's repeat exclusion. The order book falls back to `records[0]` even when that rec

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1', 'F2']}

## Fix pass
pass 1 (review)

## Hidden acceptance suite
Hidden acceptance suite on trusted main `2f613d88da`: **793/793** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-core-facts.test.js | 13 | 13 |  |
| acc-decimal.test.js | 7 | 7 |  |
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
| acc-order-checks.test.js | 17 | 17 |  |
| acc-order-facts.test.js | 9 | 9 |  |
| acc-order-links.test.js | 7 | 7 |  |
| acc-order-sessions.test.js | 8 | 8 |  |
| acc-order-story.test.js | 12 | 12 |  |
| acc-orderbook.test.js | 23 | 23 |  |
| acc-orders-page.test.js | 13 | 13 |  |
| acc-orders.test.js | 10 | 10 |  |
| acc-page.test.js | 5 | 5 |  |
| acc-pager.test.js | 24 | 24 |  |
| acc-paging.test.js | 14 | 14 |  |
| acc-parties.test.js | 17 | 17 |  |
| acc-performance.test.js | 2 | 2 |  |
| acc-pick.test.js | 10 | 10 |  |
| acc-presentation.test.js | 21 | 21 |  |
| acc-reader-page.test.js | 20 | 20 |  |
| acc-readers.test.js | 12 | 12 |  |
| acc-rejects.test.js | 13 | 13 |  |
| acc-repeats.test.js | 16 | 16 |  |
| acc-resend-early.test.js | 3 | 3 |  |
| acc-resend.test.js | 13 | 13 |  |
| acc-restart.test.js | 6 | 6 |  |
| acc-sequence.test.js | 15 | 15 |  |
| acc-session-end.test.js | 19 | 19 |  |
| acc-sessions-page.test.js | 16 | 16 |  |
| acc-sessions-step4-page.test.js | 11 | 11 |  |
| acc-sessions.test.js | 16 | 16 |  |
| acc-single-byte.test.js | 9 | 9 |  |
| acc-structure.test.js | 11 | 11 |  |
| acc-summary.test.js | 18 | 18 |  |
| acc-timeline.test.js | 13 | 13 |  |
| acc-trades.test.js | 14 | 14 |  |
| acc-values.test.js | 15 | 15 |  |

Host copies from commit `556da39c8ac7`: 57 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- none

Newly passing: 13. No regressions.
