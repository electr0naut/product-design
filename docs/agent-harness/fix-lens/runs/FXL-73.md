# FXL-73: evidence

Patch: `FXL-73.patch` (`git format-patch 7f3c8b2..4d605b7` of the trusted repo).
```
4d605b7 FXL-73 Paginate sessions and trading summary
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 2 | 54 | 465380 | 23360 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 2 | 37 | 336388 | 14363 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 37 | 392783 | 172070 | 0.1786 |
| scribe | deepseek-flash | deepseek | 2 | 56 | 81438 | 25689 | 0.0357 |
| triage | qwen3.7-plus | alibaba-token-plan | 2 | 14 | 57455 | 4281 | 0.0000 |

Claude on the review(s): **$0.8653**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-05 20:00 +0100: 7 calls, $6.67 so far; last answer `rejected` (isUsingOverage True, overageInUse True, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 3 calls, $2.26

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 16:46:40 |  |
| gates run 1 | 17:49:29 | 190 s (mutation 92 s) |
| review run 1 | 17:56:34 | 419 s |
| approval | 17:56:34 |  |
| scribe done | 18:13:04 |  |

Before the first gates run (triage, plan, implementation): 3579 s. Whole ticket: 5184 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/filepage.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 9; lint True; pass_to_pass True
- Mutation (stryker): killed 62, survived 8, timeout 0, no tests 1, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/main.js:116 `if (isBusy()) return;` -> `false` ACs ['AC1', 'AC4']
- src/main.js:121 `if (isBusy()) return;` -> `false` ACs ['AC2', 'AC3', 'AC4']
- src/render.js:46 `if (pager) drawPager(trades, pager, destination => handlers?.setTradeP` -> `handlers?.setTradePage(destination)` ACs ['AC2', 'AC3', 'AC4']
- src/render.js:46 `if (pager) drawPager(trades, pager, destination => handlers?.setTradeP` -> `handlers.setTradePage` ACs ['AC2', 'AC3', 'AC4']
- src/render.js:88 `if (pager) drawPager(panel, pager, destination => handlers?.setSession` -> `handlers?.setSessionPage(destination)` ACs ['AC1', 'AC4']
- src/render.js:88 `if (pager) drawPager(panel, pager, destination => handlers?.setSession` -> `handlers.setSessionPage` ACs ['AC1', 'AC4']
- src/render.js:148 `if (pager) drawPager(panel, pager, destination => handlers?.setOrderPa` -> `handlers?.setOrderPage(destination)` ACs []
- src/render.js:148 `if (pager) drawPager(panel, pager, destination => handlers?.setOrderPa` -> `handlers.setOrderPage` ACs []
- Host copies the review read: commit `ef75889c4a36`, design sha256 `c62f0c3bf957`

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
Hidden acceptance suite on trusted main `4d605b7afd`: **972/983** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-core-facts.test.js | 13 | 13 |  |
| acc-core.test.js | 15 | 15 |  |
| acc-decimal.test.js | 7 | 7 |  |
| acc-decode.test.js | 5 | 5 |  |
| acc-delimited.test.js | 19 | 19 |  |
| acc-delimiters.test.js | 14 | 14 |  |
| acc-dictionary.test.js | 5 | 5 |  |
| acc-events.test.js | 10 | 10 |  |
| acc-executions.test.js | 15 | 15 |  |
| acc-facts.test.js | 18 | 18 |  |
| acc-filepage.test.js | 23 | 23 |  |
| acc-files.test.js | 15 | 15 |  |
| acc-filespage.test.js | 10 | 10 |  |
| acc-filework.test.js | 21 | 21 |  |
| acc-filters.test.js | 8 | 8 |  |
| acc-findings-page.test.js | 21 | 21 |  |
| acc-findings.test.js | 39 | 39 |  |
| acc-framing-rules.test.js | 10 | 10 |  |
| acc-framing.test.js | 8 | 8 |  |
| acc-group-findings.test.js | 13 | 13 |  |
| acc-groups-page.test.js | 10 | 10 |  |
| acc-groups.test.js | 24 | 24 |  |
| acc-gzip.test.js | 11 | 11 |  |
| acc-headless.test.js | 10 | 10 |  |
| acc-heartbeats.test.js | 39 | 39 |  |
| acc-keep.test.js | 6 | 6 |  |
| acc-leftout-cancelled.test.js | 7 | 7 |  |
| acc-leftout.test.js | 50 | 50 |  |
| acc-limits.test.js | 4 | 4 |  |
| acc-list-pages.test.js | 7 | 7 |  |
| acc-order-checks.test.js | 17 | 17 |  |
| acc-order-facts.test.js | 9 | 9 |  |
| acc-order-links.test.js | 7 | 7 |  |
| acc-order-sessions.test.js | 8 | 8 |  |
| acc-order-sort.test.js | 0 | 7 |  |
| acc-order-story.test.js | 12 | 12 |  |
| acc-orderbook.test.js | 23 | 23 |  |
| acc-orders-page.test.js | 17 | 17 |  |
| acc-orders.test.js | 10 | 10 |  |
| acc-page.test.js | 5 | 5 |  |
| acc-pager.test.js | 24 | 24 |  |
| acc-paging.test.js | 14 | 14 |  |
| acc-parties.test.js | 17 | 17 |  |
| acc-performance.test.js | 2 | 2 |  |
| acc-pick.test.js | 9 | 10 |  |
| acc-pieces.test.js | 26 | 26 |  |
| acc-present-data.test.js | 6 | 6 |  |
| acc-present.test.js | 9 | 9 |  |
| acc-presentation.test.js | 21 | 21 |  |
| acc-reader-page.test.js | 20 | 20 |  |
| acc-readers.test.js | 12 | 12 |  |
| acc-rejects.test.js | 13 | 13 |  |
| acc-repeats.test.js | 16 | 16 |  |
| acc-resend-early.test.js | 3 | 3 |  |
| acc-resend.test.js | 13 | 13 |  |
| acc-restart.test.js | 6 | 6 |  |
| acc-search-files.test.js | 8 | 8 |  |
| acc-search.test.js | 15 | 15 |  |
| acc-sequence.test.js | 15 | 15 |  |
| acc-session-end.test.js | 19 | 19 |  |
| acc-sessions-page.test.js | 16 | 16 |  |
| acc-sessions-step4-page.test.js | 11 | 11 |  |
| acc-sessions.test.js | 16 | 16 |  |
| acc-single-byte.test.js | 9 | 9 |  |
| acc-source-checks.test.js | 1 | 4 |  |
| acc-structure.test.js | 11 | 11 |  |
| acc-summary.test.js | 18 | 18 |  |
| acc-timeline.test.js | 13 | 13 |  |
| acc-trades.test.js | 14 | 14 |  |
| acc-values.test.js | 15 | 15 |  |
| acc-worker.test.js | 3 | 3 |  |

Host copies from commit `ef75889c4a36`: 73 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filepage.test.js > more than one file: the page says it reads one at a time, and reads nothing`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-order-sort.test.js > FXL-74 AC1 the select Sort orders by, with First message the default, and the list in today's order` (fail)
- `test/acc-order-sort.test.js > FXL-74 AC2 Last message puts the most recent last message first; State groups by state text A to Z, each by first message` (fail)
- `test/acc-order-sort.test.js > FXL-74 AC3 #order-find keeps the orders with an id containing its text, case included` (fail)
- `test/acc-order-sort.test.js > FXL-74 AC3 the page line counts the orders listed and says shown when the find narrows them` (fail)
- `test/acc-order-sort.test.js > FXL-74 AC4 sorting and finding do not change the cards, the timeline, the page of messages or the selected order's story` (fail)
- `test/acc-order-sort.test.js > FXL-74 AC5 sorting and finding go back to page 1 of the order list; an empty #order-find lists every order again` (fail)
- `test/acc-order-sort.test.js > FXL-74 div#order-tools is part of the page, after the search form and before #summary; disabled with no log, hidden with no orders` (fail)
- `test/acc-pick.test.js > a thousand averages on a half at the ninth decimal, each checked against whole-number arithmetic` (fail)
- `test/acc-source-checks.test.js > filework tests read no file under src and do not import auditSource` (fail)
- `test/acc-source-checks.test.js > static checks name the contained-modules test with the four modules and four checks` (fail)
- `test/acc-source-checks.test.js > the wrapper test still drives open and view and checks both answers` (fail)

Newly passing: 12. **REGRESSIONS (passed before, not now): `test/acc-pick.test.js > a thousand averages on a half at the ninth decimal, each checked against whole-number arithmetic`**

**The queue holds** (hidden regression). Nothing after FXL-73 starts until a `release` decision for FXL-73 (or for a `hold before` card).

**Warning:** cards ran during the hidden run: ['RCD-13 · planner'].
