# FXL-93: evidence

Patch: `FXL-93.patch` (`git format-patch c31560c..808f38c` of the trusted repo).
```
808f38c FXL-93: Validate gzip boundaries even when lengths match
551037c FXL-93: Recover queued gzip output at member boundaries
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 2 | 47 | 379196 | 15459 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 13 | 125505 | 4673 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 23 | 287602 | 178709 | 0.1570 |
| scribe | deepseek-flash | deepseek | 1 | 84 | 117231 | 48151 | 0.0707 |

Claude on the review(s): **$3.2669**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-20 09:00 +0100: 4 calls, $3.27 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 4 calls, $3.27

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 05:40:10 |  |
| gates run 1 | 05:53:44 | 190 s (mutation 109 s) |
| review run 1 | 06:00:25 | 395 s |
| gates run 2 | 06:12:29 | 225 s (mutation 140 s) |
| review run 2 | 06:21:12 | 517 s |
| approval | 06:21:12 |  |
| scribe done | 06:48:49 |  |

Before the first gates run (triage, plan, implementation): 624 s. Whole ticket: 4118 s.

## Tier, gates, mutation
- Tier: **standard** (no high- or low-risk signal); refuter skipped: False
- Gates: passed **True**; valid tests 5; lint True; pass_to_pass True
- Mutation (stryker): killed 91, survived 44, timeout 7, no tests 5, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/filework.js:50 `pending ??= reader.read().then(result => ({ result }), error => ({ err` -> `{}` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/filework.js:48 `const written = write.then(() => null, error => ({ error }));` -> `() => undefined` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/filework.js:50 `pending ??= reader.read().then(result => ({ result }), error => ({ err` -> `() => undefined` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/filework.js:48 `const written = write.then(() => null, error => ({ error }));` -> `{}` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/filework.js:52 `checkActive();` -> `;` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/filework.js:54 `if ('error' in next) throw next.error;` -> `false` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/filework.js:54 `if ('error' in next) throw next.error;` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/filework.js:60 `if (failure) throw failure.error;` -> `false` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/filework.js:57 `if (next.result.value.length) yield next.result.value;` -> `true` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/filework.js:64 `close: () => drain(writer.close(), true),` -> `false` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/filework.js:68 `finally {` -> `{}` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/filework.js:116 `return error instanceof TypeError || error?.code === 'Z_DATA_ERROR' ||` -> `error.code` ACs ['AC3']
- Host copies the review read: commit `3fc19db747a2`, design sha256 `d8c1a719d75f`

## Reviews that led to a fix pass
### review 1 (cost $2.3626, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': []})
- F1 [high, conf 90] src/filework.js:179 The recovery validation is skipped whenever `trailer === (produced >>> 0)` and `before === produced`, so the member is never closed or validated before the old stream is cancelled. A damaged large mem
- F1: proven=True (AssertionError: assertion failed) test `test/gzip-forged-length.test.js > refuses a damaged member whose forged length matches the emitted bytes`


## Findings and proofs (final review)
Findings:
none

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': []}

## Fix pass
pass 1 (review)

## Hidden acceptance suite
Hidden acceptance suite on trusted main `808f38c1a0`: **1400/1400** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-cancel-ahead.test.js | 50 | 50 |  |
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
| acc-limit-cells.test.js | 11 | 11 |  |
| acc-limit-fields.test.js | 18 | 18 |  |
| acc-limit-members.test.js | 8 | 8 |  |
| acc-limit-numbers.test.js | 15 | 15 |  |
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
| acc-policy-meta.test.js | 12 | 12 |  |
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
| acc-vendor-hashes.test.js | 13 | 13 |  |
| acc-worker-life.test.js | 6 | 6 |  |
| acc-worker.test.js | 3 | 3 |  |

Host copies from commit `3fc19db747a2`: 95 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filepage.test.js > more than one file: the page says it reads one at a time, and reads nothing`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-keep.test.js > Close file keeps the worker: the next file goes to the same one`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-list-pages.test.js > FXL-73 the session notes and rules under the table stay whole on every page of sessions`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-source-checks.test.js > the four modules pass the same checks`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- none

Newly passing: 0. No regressions.
