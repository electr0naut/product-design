# FXL-61: evidence

Patch: `FXL-61.patch` (`git format-patch 2f613d8..0858bee` of the trusted repo).
```
0858bee FXL-61: frame FIX logs from byte pieces
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 18 | 161858 | 12614 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 12 | 113051 | 6424 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 28 | 283212 | 352849 | 0.2688 |
| scribe | deepseek-flash | deepseek | 1 | 63 | 67936 | 37390 | 0.0456 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 65464 | 4343 | 0.0000 |

Claude on the review(s): **$1.1388**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-02 21:40 +0100: 1 calls, $1.14 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 1 calls, $1.14

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 15:14:30 |  |
| gates run 1 | 15:26:00 | 68 s (mutation 54 s) |
| review run 1 | 15:54:47 | 589 s |
| approval | 15:54:47 |  |
| scribe done | 16:02:40 |  |

Before the first gates run (triage, plan, implementation): 621 s. Whole ticket: 2890 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/framing.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 12; lint True; pass_to_pass True
- Mutation (stryker): killed 161, survived 24, timeout 7, no tests 34, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/framing.js:207 `if (separated) {` -> `true` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/pieces.js:16 `for (let i = 0; i < part.length; i += CONVERSION_BYTES) {` -> `i <= part.length` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/pieces.js:36 `if (text.length) {` -> `true` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/pieces.js:18 `if (length >= PIECE_BYTES) {` -> `length > PIECE_BYTES` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/pieces.js:18 `if (length >= PIECE_BYTES) {` -> `false` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/pieces.js:61 `pendingCR = -1;` -> `+1` ACs ['AC7', 'AC8']
- src/pieces.js:38 `length += text.length;` -> `length -= text.length` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/pieces.js:42 `if (length) yield chunks.join('');` -> `true` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/pieces.js:70 `const grown = new Uint8Array(Math.max(size, Math.min(maxBytes, pending` -> `Math.max(maxBytes, pending.length * 2)` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/pieces.js:70 `const grown = new Uint8Array(Math.max(size, Math.min(maxBytes, pending` -> `pending.length / 2` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/pieces.js:69 `if (size > pending.length) {` -> `size >= pending.length` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/pieces.js:85 `if (messages > maxMessages) {` -> `{}` ACs ['AC7']
- Host copies the review read: commit `47c205ab749b`, design sha256 `047d3e0045b3`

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
Hidden acceptance suite on trusted main `0858beee45`: **823/823** pass.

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
| acc-orders-page.test.js | 17 | 17 |  |
| acc-orders.test.js | 10 | 10 |  |
| acc-page.test.js | 5 | 5 |  |
| acc-pager.test.js | 24 | 24 |  |
| acc-paging.test.js | 14 | 14 |  |
| acc-parties.test.js | 17 | 17 |  |
| acc-performance.test.js | 2 | 2 |  |
| acc-pick.test.js | 10 | 10 |  |
| acc-pieces.test.js | 26 | 26 |  |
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

Host copies from commit `47c205ab749b`: 58 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- none

Newly passing: 30. No regressions.
