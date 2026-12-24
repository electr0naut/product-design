# FXL-71: evidence

Patch: `FXL-71.patch` (`git format-patch 5be8388..76a22a4` of the trusted repo).
```
76a22a4 FXL-71 Search pasted FIX messages
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 2 | 58 | 491133 | 26550 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 2 | 28 | 261858 | 12626 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 14 | 164136 | 87553 | 0.0810 |
| scribe | deepseek-flash | deepseek | 1 | 60 | 68137 | 34558 | 0.0428 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 30370 | 3193 | 0.0000 |

Claude on the review(s): **$1.1579**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-05 15:00 +0100: 1 calls, $1.16 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 1 calls, $1.16

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 11:28:33 |  |
| gates run 1 | 11:58:22 | 324 s (mutation 229 s) |
| review run 1 | 12:06:03 | 455 s |
| approval | 12:06:03 |  |
| scribe done | 12:53:47 |  |

Before the first gates run (triage, plan, implementation): 1465 s. Whole ticket: 5114 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/filters.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 13; lint True; pass_to_pass True
- Mutation (stryker): killed 93, survived 21, timeout 0, no tests 1, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/filters.js:7 `const number = /^#(\d+)$/.exec(trimmed);` -> `/#(\d+)$/` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/filters.js:9 `const field = /^(\d+)=(.+)$/s.exec(trimmed);` -> `/^(\d+)=(.+)/s` ACs ['AC1', 'AC2', 'AC3', 'AC5', 'AC6', 'AC7']
- src/filters.js:19 `if (query === null) return true;` -> `false` ACs ['AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/main.js:135 `if (searchBox.disabled) return;` -> `false` ACs ['AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/main.js:136 `const query = searchBox.value.trim();` -> `searchBox.value` ACs ['AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/main.js:137 `if (query) view.search = query;` -> `true` ACs ['AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/main.js:151 `const searchable = result.ok && result.reader.id === 'fix' && (result.` -> `true` ACs ['AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/main.js:151 `const searchable = result.ok && result.reader.id === 'fix' && (result.` -> `true` ACs ['AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/main.js:151 `const searchable = result.ok && result.reader.id === 'fix' && (result.` -> `result.ok && result.reader.id === 'fix' || result.` ACs ['AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/main.js:151 `const searchable = result.ok && result.reader.id === 'fix' && (result.` -> `result.ok || result.reader.id === 'fix'` ACs ['AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/main.js:151 `const searchable = result.ok && result.reader.id === 'fix' && (result.` -> `true` ACs ['AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/main.js:151 `const searchable = result.ok && result.reader.id === 'fix' && (result.` -> `true` ACs ['AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- Host copies the review read: commit `84f3594ed95f`, design sha256 `0a38b05327a7`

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
Hidden acceptance suite on trusted main `76a22a4406`: **947/979** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-core-facts.test.js | 13 | 13 |  |
| acc-core.test.js | 14 | 15 |  |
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
| acc-list-pages.test.js | 0 | 7 |  |
| acc-order-checks.test.js | 17 | 17 |  |
| acc-order-facts.test.js | 9 | 9 |  |
| acc-order-links.test.js | 7 | 7 |  |
| acc-order-sessions.test.js | 8 | 8 |  |
| acc-order-sort.test.js | 0 | 7 |  |
| acc-order-story.test.js | 12 | 12 |  |
| acc-orderbook.test.js | 22 | 23 |  |
| acc-orders-page.test.js | 17 | 17 |  |
| acc-orders.test.js | 10 | 10 |  |
| acc-page.test.js | 5 | 5 |  |
| acc-pager.test.js | 23 | 24 |  |
| acc-paging.test.js | 14 | 14 |  |
| acc-parties.test.js | 17 | 17 |  |
| acc-performance.test.js | 2 | 2 |  |
| acc-pick.test.js | 10 | 10 |  |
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
| acc-search-files.test.js | 0 | 8 |  |
| acc-search.test.js | 8 | 15 |  |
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
| acc-worker.test.js | 3 | 3 |  |

Host copies from commit `84f3594ed95f`: 72 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filepage.test.js > more than one file: the page says it reads one at a time, and reads nothing`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-core.test.js > 60,000 different messages have 60,000 identities, each half different too, made in good time` (fail)
- `test/acc-list-pages.test.js > FXL-73 AC1 450 sessions: 200 at a time with the page line, First and Previous disabled on the first page` (fail)
- `test/acc-list-pages.test.js > FXL-73 AC2 250 symbols: the summary 200 rows at a time; a filter that leaves 3 symbols shows no page line` (fail)
- `test/acc-list-pages.test.js > FXL-73 AC3 on page 2 of the summary, a filter, a search and the selected order each go back to its page 1` (fail)
- `test/acc-list-pages.test.js > FXL-73 AC4 the page of sessions or symbols and the page of messages do not move each other` (fail)
- `test/acc-list-pages.test.js > FXL-73 AC5 200 rows or fewer: no session or trade pager; one row more: a pager` (fail)
- `test/acc-list-pages.test.js > FXL-73 each list pager is one nav.pager with the page line and the four buttons, above its table` (fail)
- `test/acc-list-pages.test.js > FXL-73 the session notes and rules under the table stay whole on every page of sessions` (fail)
- `test/acc-order-sort.test.js > FXL-74 AC1 the select Sort orders by, with First message the default, and the list in today's order` (fail)
- `test/acc-order-sort.test.js > FXL-74 AC2 Last message puts the most recent last message first; State groups by state text A to Z, each by first message` (fail)
- `test/acc-order-sort.test.js > FXL-74 AC3 #order-find keeps the orders with an id containing its text, case included` (fail)
- `test/acc-order-sort.test.js > FXL-74 AC3 the page line counts the orders listed and says shown when the find narrows them` (fail)
- `test/acc-order-sort.test.js > FXL-74 AC4 sorting and finding do not change the cards, the timeline, the page of messages or the selected order's story` (fail)
- `test/acc-order-sort.test.js > FXL-74 AC5 sorting and finding go back to page 1 of the order list; an empty #order-find lists every order again` (fail)
- `test/acc-order-sort.test.js > FXL-74 div#order-tools is part of the page, after the search form and before #summary; disabled with no log, hidden with no orders` (fail)
- `test/acc-orderbook.test.js > 9,000 fills of one order are read in under 1 second` (fail)
- `test/acc-pager.test.js > 450 messages: the page line and the cards of pages 1, 2 and 3` (fail)
- `test/acc-search-files.test.js > FXL-72 AC1 one file, two or three files and a gzip file each give, for each kind of search, the messages of the log pasted` (fail)
- `test/acc-search-files.test.js > FXL-72 AC2 a message cut over two files is found by text that crosses the cut` (fail)
- `test/acc-search-files.test.js > FXL-72 AC3 after a search, a page change, another filter and removing the search read the files no more` (fail)
- `test/acc-search-files.test.js > FXL-72 AC4 two searches, the second sent before the first ends, are answered once, for the second` (fail)
- `test/acc-search-files.test.js > FXL-72 AC5 on the page: a search on a file is sent as view.search, and Searching is shown in the progress line without Cancel` (fail)
- `test/acc-search-files.test.js > FXL-72 AC5 while a search reads, the worker posts progress with the step Searching` (fail)
- `test/acc-search-files.test.js > FXL-72 AC6 a search on files makes no request and keeps nothing in storage` (fail)
- `test/acc-search-files.test.js > FXL-72 the queries of this file find what they should in the log written here` (fail)
- `test/acc-search.test.js > FXL-71 AC2 `|` stands for the delimiter: adjacent fields are found in SOH, |, ^A and <SOH> logs` (fail)
- `test/acc-search.test.js > FXL-71 AC2 a text search finds a message whose text holds it, without ASCII case` (fail)
- `test/acc-search.test.js > FXL-71 AC3 tag=value: the exact value, case included, wherever the field is in the message` (fail)
- `test/acc-search.test.js > FXL-71 AC4 #N finds message N and nothing else; past the end nothing, with the words of the filters` (fail)
- `test/acc-search.test.js > FXL-71 AC5 a search combines with the other filters and with a picked order: both apply` (fail)
- `test/acc-search.test.js > FXL-71 AC5 a search narrows the strip, timeline, cards, order list and trading summary, and hides malformed messages` (fail)
- `test/acc-search.test.js > FXL-71 the log of this file reads as written: ten valid messages and one malformed` (fail)

Newly passing: 8. **REGRESSIONS (passed before, not now): `test/acc-core.test.js > 60,000 different messages have 60,000 identities, each half different too, made in good time`, `test/acc-orderbook.test.js > 9,000 fills of one order are read in under 1 second`, `test/acc-pager.test.js > 450 messages: the page line and the cards of pages 1, 2 and 3`**

**The queue holds** (hidden regression). Nothing after FXL-71 starts until a `release` decision for FXL-71 (or for a `hold before` card).
