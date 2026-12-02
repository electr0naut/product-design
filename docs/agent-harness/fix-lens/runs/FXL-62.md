# FXL-62: evidence

Patch: `FXL-62.patch` (`git format-patch 0858bee..ca7bd99` of the trusted repo).
```
ca7bd99 FXL-62 Audit the renderer and presenter import boundary
df077ec FXL-62 Split presentation from DOM rendering
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 2 | 50 | 574310 | 22719 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 10 | 106447 | 5168 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 30 | 531566 | 154655 | 0.1863 |
| scribe | deepseek-flash | deepseek | 1 | 70 | 57537 | 40139 | 0.0467 |

Claude on the review(s): **$1.2972**.
Claude's usage windows these calls counted against:
- `seven_day`, resets 2026-12-04 19:00 +0100: 1 calls, $1.30 so far; last answer `allowed_warning` (isUsingOverage False, overageDisabledReason org_level_disabled, overageEnabled False, overageStatus rejected, surpassedThreshold 0.75, utilization 0.76); of that, this ticket: 1 calls, $1.30

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 16:06:16 |  |
| gates run 1 | 16:52:51 | 350 s (mutation 321 s) |
| review run 1 | 17:08:30 | 934 s |
| approval | 17:08:30 |  |
| scribe done | 17:34:14 |  |

Before the first gates run (triage, plan, implementation): 2445 s. Whole ticket: 5277 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/render.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 9; lint True; pass_to_pass True
- Mutation (stryker): killed 808, survived 61, timeout 0, no tests 6, unrun 0, static (not measured) 33; incomplete: False; error: None
- Survivors (up to 12):
- src/present.js:7 `const direction = (sender, target) => `${sender ?? ''} → ${target ?? '` -> `"Stryker was here!"` ACs ['AC2']
- src/present.js:7 `const direction = (sender, target) => `${sender ?? ''} → ${target ?? '` -> `"Stryker was here!"` ACs ['AC2']
- src/present.js:27 `const signed = compare(net, ZERO) > 0 && netShown.text !== '0' ? `+${n` -> `compare(net, ZERO) >= 0` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4']
- src/present.js:39 `const stat = (text, style = 'stat') => stats.push({ style, text });` -> `""` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5']
- src/present.js:69 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `true` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5']
- src/present.js:69 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `key !== 'session' || key !== 'findings'` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5']
- src/present.js:69 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `true` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5']
- src/present.js:69 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `""` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5']
- src/present.js:69 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `true` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5']
- src/present.js:69 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `""` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5']
- src/present.js:146 `const quantity = filled == null ? null : parse(filled);` -> `false` ACs ['AC0', 'AC1', 'AC2', 'AC4']
- src/present.js:160 `state: entry?.state ? orderStateText(entry) : null,` -> `entry.state` ACs ['AC0', 'AC1', 'AC2', 'AC4']
- Host copies the review read: commit `70592b922d1d`, design sha256 `047d3e0045b3`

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
Hidden acceptance suite on trusted main `ca7bd9947d`: **838/900** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-core-facts.test.js | 13 | 13 |  |
| acc-core.test.js | 0 | 15 | module did not import (feature not built yet?) |
| acc-decimal.test.js | 7 | 7 |  |
| acc-decode.test.js | 5 | 5 |  |
| acc-delimited.test.js | 19 | 19 |  |
| acc-delimiters.test.js | 14 | 14 |  |
| acc-dictionary.test.js | 5 | 5 |  |
| acc-events.test.js | 10 | 10 |  |
| acc-executions.test.js | 15 | 15 |  |
| acc-facts.test.js | 18 | 18 |  |
| acc-filepage.test.js | 0 | 23 | module did not import (feature not built yet?) |
| acc-filework.test.js | 0 | 21 | module did not import (feature not built yet?) |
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
| acc-orders-page.test.js | 17 | 17 |  |
| acc-orders.test.js | 10 | 10 |  |
| acc-page.test.js | 5 | 5 |  |
| acc-pager.test.js | 24 | 24 |  |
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
| acc-worker.test.js | 0 | 3 |  |

Host copies from commit `70592b922d1d`: 64 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-core.test.js > <collection>` (error)
- `test/acc-filepage.test.js > <collection>` (error)
- `test/acc-filework.test.js > <collection>` (error)
- `test/acc-worker.test.js > the file work and what it loads make no request and keep nothing in storage` (fail)
- `test/acc-worker.test.js > worker.js holds no logic of its own and loads nothing from elsewhere` (fail)
- `test/acc-worker.test.js > worker.js: a message of the page goes to the file work, and its answers are posted` (fail)

Newly passing: 15. No regressions.
