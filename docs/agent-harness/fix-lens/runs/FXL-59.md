# FXL-59: evidence

Patch: `FXL-59.patch` (`git format-patch b599dad..3fcad82` of the trusted repo).
```
3fcad82 FXL-59: only execution reports are listed as copies of one execution
6156d55 FXL-59: link duplicate executions and status request answers
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | deepseek-v4.1-flash-1017 | alibaba-token-plan | 2 | 74 | 151861 | 38786 | 0.0000 |
| planner | qwen3.7-plus | alibaba-token-plan | 1 | 18 | 209771 | 18243 | 0.0275 |
| reviewer | deepseek-flash | deepseek | 2 | 19 | 230015 | 104554 | 0.1002 |
| scribe | deepseek-flash | deepseek | 1 | 38 | 50680 | 18731 | 0.0256 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 29019 | 2703 | 0.0000 |

Claude on the review(s): **$4.6248**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-01 05:40 +0100: 10 calls, $10.71 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 4 calls, $4.62

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 01:26:04 |  |
| gates run 1 | 01:43:46 | 66 s (mutation 50 s) |
| review run 1 | 01:52:18 | 506 s |
| gates run 2 | 01:57:12 | 66 s (mutation 50 s) |
| gates run 3 | 02:00:07 | 65 s (mutation 48 s) |
| review run 2 | 02:05:09 | 296 s |
| approval | 02:05:09 |  |
| scribe done | 02:08:52 |  |

Before the first gates run (triage, plan, implementation): 997 s. Whole ticket: 2568 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/analyse.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 12; lint True; pass_to_pass True
- Mutation (stryker): killed 89, survived 29, timeout 0, no tests 1, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/analyse.js:17 `const links = ['also', 'answer', 'answers'].some(key => Object.hasOwn(` -> `() => undefined` ACs []
- src/analyse.js:17 `const links = ['also', 'answer', 'answers'].some(key => Object.hasOwn(` -> `[]` ACs []
- src/analyse.js:17 `const links = ['also', 'answer', 'answers'].some(key => Object.hasOwn(` -> `""` ACs []
- src/analyse.js:17 `const links = ['also', 'answer', 'answers'].some(key => Object.hasOwn(` -> `['also', 'answer', 'answers'].every(key => Object.` ACs []
- src/analyse.js:17 `const links = ['also', 'answer', 'answers'].some(key => Object.hasOwn(` -> `""` ACs []
- src/analyse.js:17 `const links = ['also', 'answer', 'answers'].some(key => Object.hasOwn(` -> `""` ACs []
- src/analyse.js:18 `if (!Object.hasOwn(record, 'notes') && !links && !findings.some(isOrde` -> `false` ACs []
- src/analyse.js:18 `if (!Object.hasOwn(record, 'notes') && !links && !findings.some(isOrde` -> `Object.hasOwn(record, 'notes')` ACs []
- src/analyse.js:18 `if (!Object.hasOwn(record, 'notes') && !links && !findings.some(isOrde` -> `true` ACs []
- src/analyse.js:18 `if (!Object.hasOwn(record, 'notes') && !links && !findings.some(isOrde` -> `!Object.hasOwn(record, 'notes') || !links` ACs []
- src/analyse.js:18 `if (!Object.hasOwn(record, 'notes') && !links && !findings.some(isOrde` -> `""` ACs []
- src/analyse.js:38 `for (const [request, answer] of book.answers) if (answer !== null) ans` -> `true` ACs ['AC2']
- Host copies the review read: commit `37b6e4a51183`, design sha256 `6d807d5edc81`

## Reviews that led to a fix pass
### review 1 (cost $2.834, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': []})
- F1 [high, conf 95] src/orderbook.js:25 duplicates() never checks order.report === true. It takes every record in the group that counts and has an execId, so client messages that carry an ExecID are listed in `also` as other copies of an ex
- F1: proven=True (AssertionError: assertion failed) test `test/orderbook-also-reports.test.js > test_analyse_dont_know_trade_is_not_listed_as_copy_of_execution`


## Findings and proofs (final review)
Findings:
none

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': []}

## Fix pass
pass 1 (review)

## Hidden acceptance suite
Hidden acceptance suite on trusted main `3fcad826b2`: **781/781** pass.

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

Host copies from commit `37b6e4a51183`: 56 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- none

Newly passing: 7. No regressions.
