# FXL-89: evidence

Patch: `FXL-89.patch` (`git format-patch 6558882..a809590` of the trusted repo).
```
a809590 Summarize resend requests with more than twenty answer runs
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 25 | 242738 | 15015 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 2 | 32 | 366605 | 10910 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 5 | 43551 | 46407 | 0.0350 |
| scribe | deepseek-flash | deepseek | 1 | 83 | 95647 | 53859 | 0.0709 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 76396 | 8256 | 0.0000 |

Claude on the review(s): **$0.4595**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-12 04:30 +0100: 1 calls, $0.46 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 1 calls, $0.46

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 19:56:37 |  |
| gates run 1 | 00:27:27 | 220 s (mutation 132 s) |
| review run 1 | 00:37:00 | 567 s |
| approval | 00:37:00 |  |
| scribe done | 01:26:10 |  |

Before the first gates run (triage, plan, implementation): 16030 s. Whole ticket: 19773 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/fxl87-catalog.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 12; lint True; pass_to_pass True
- Mutation (stryker): killed 163, survived 27, timeout 3, no tests 0, unrun 0, static (not measured) 4; incomplete: False; error: None
- Survivors (up to 12):
- src/timeline.js:74 `return 2 * resent[node] + 1 - (first[node] === RESENT) - (last[node] =` -> `2 * resent[node] + 1 - (first[node] === RESENT) + ` ACs ['AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC8']
- src/timeline.js:74 `return 2 * resent[node] + 1 - (first[node] === RESENT) - (last[node] =` -> `false` ACs ['AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC8']
- src/timeline.js:71 `if (level === RESENT) return 1;` -> `false` ACs ['AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:78 `if (level <= low[node]) return;` -> `level < low[node]` ACs ['AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:84 `last[node] = Math.max(last[node], level);` -> `Math.min(last[node], level)` ACs ['AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:101 `const seam = last[a] === first[b] ? last[a] : UNANSWERED;` -> `false` ACs ['AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:102 `answered[node] = answered[a] + answered[b] - (seam !== UNANSWERED);` -> `answered[a] + answered[b] + (seam !== UNANSWERED)` ACs ['AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:102 `answered[node] = answered[a] + answered[b] - (seam !== UNANSWERED);` -> `false` ACs ['AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:103 `resent[node] = resent[a] + resent[b] - (seam === RESENT);` -> `resent[a] + resent[b] + (seam === RESENT)` ACs ['AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:103 `resent[node] = resent[a] + resent[b] - (seam === RESENT);` -> `false` ACs ['AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:109 `if (end <= from || stop <= begin) return;` -> `end < from` ACs ['AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:109 `if (end <= from || stop <= begin) return;` -> `stop < begin` ACs ['AC10', 'AC2', 'AC3', 'AC4', 'AC5', 'AC5a', 'AC5b', 'AC5c', 'AC5d', 'AC6', 'AC7', 'AC8', 'AC9']
- Host copies the review read: commit `5c81ddda3110`, design sha256 `d8c1a719d75f`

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
Hidden acceptance suite on trusted main `a809590c26`: **1273/1273** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-caps.test.js | 20 | 20 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-close-page.test.js | 30 | 30 |  |
| acc-close-work.test.js | 16 | 16 |  |
| acc-core-facts.test.js | 13 | 13 |  |
| acc-core.test.js | 15 | 15 |  |
| acc-decimal.test.js | 7 | 7 |  |
| acc-decode.test.js | 5 | 5 |  |
| acc-delimited.test.js | 19 | 19 |  |
| acc-delimiters.test.js | 14 | 14 |  |
| acc-dictionary.test.js | 5 | 5 |  |
| acc-duplicates.test.js | 13 | 13 |  |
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
| acc-headers-meta.test.js | 8 | 8 |  |
| acc-headless.test.js | 10 | 10 |  |
| acc-heartbeats.test.js | 39 | 39 |  |
| acc-i18n-logic.test.js | 25 | 25 |  |
| acc-i18n-page.test.js | 30 | 30 |  |
| acc-i18n-present.test.js | 25 | 25 |  |
| acc-i18n.test.js | 23 | 23 |  |
| acc-keep.test.js | 6 | 6 |  |
| acc-leftout-cancelled.test.js | 7 | 7 |  |
| acc-leftout.test.js | 50 | 50 |  |
| acc-limits.test.js | 4 | 4 |  |
| acc-list-pages.test.js | 7 | 7 |  |
| acc-order-checks.test.js | 17 | 17 |  |
| acc-order-facts.test.js | 9 | 9 |  |
| acc-order-links.test.js | 7 | 7 |  |
| acc-order-sessions.test.js | 8 | 8 |  |
| acc-order-sort.test.js | 7 | 7 |  |
| acc-order-story.test.js | 12 | 12 |  |
| acc-orderbook.test.js | 23 | 23 |  |
| acc-orders-page.test.js | 17 | 17 |  |
| acc-orders.test.js | 10 | 10 |  |
| acc-page.test.js | 5 | 5 |  |
| acc-pager.test.js | 24 | 24 |  |
| acc-paging.test.js | 14 | 14 |  |
| acc-parties.test.js | 17 | 17 |  |
| acc-paste-bytes.test.js | 11 | 11 |  |
| acc-performance.test.js | 2 | 2 |  |
| acc-pick.test.js | 10 | 10 |  |
| acc-pieces.test.js | 26 | 26 |  |
| acc-present-data.test.js | 6 | 6 |  |
| acc-present.test.js | 9 | 9 |  |
| acc-presentation.test.js | 21 | 21 |  |
| acc-reader-page.test.js | 20 | 20 |  |
| acc-readers.test.js | 12 | 12 |  |
| acc-reading.test.js | 17 | 17 |  |
| acc-rejects.test.js | 13 | 13 |  |
| acc-release.test.js | 12 | 12 |  |
| acc-repeats.test.js | 16 | 16 |  |
| acc-resend-early.test.js | 3 | 3 |  |
| acc-resend-runs.test.js | 32 | 32 |  |
| acc-resend.test.js | 13 | 13 |  |
| acc-restart.test.js | 6 | 6 |  |
| acc-review-small.test.js | 10 | 10 |  |
| acc-safe-text.test.js | 16 | 16 |  |
| acc-search-files.test.js | 8 | 8 |  |
| acc-search.test.js | 15 | 15 |  |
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
| acc-worker-life.test.js | 6 | 6 |  |
| acc-worker.test.js | 3 | 3 |  |

Host copies from commit `5c81ddda3110`: 88 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filepage.test.js > more than one file: the page says it reads one at a time, and reads nothing`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-keep.test.js > Close file keeps the worker: the next file goes to the same one`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-list-pages.test.js > FXL-73 the session notes and rules under the table stay whole on every page of sessions`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-source-checks.test.js > the four modules pass the same checks`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- none

Newly passing: 32. No regressions.
