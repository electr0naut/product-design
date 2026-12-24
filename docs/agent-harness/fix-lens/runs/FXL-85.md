# FXL-85: evidence

Patch: `FXL-85.patch` (`git format-patch 8cdf74a..cff6c41` of the trusted repo).
```
cff6c41 FXL-85 Harden entry policy and constrain release publication
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 31 | 264746 | 15449 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 13 | 140336 | 6746 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 8 | 119866 | 50171 | 0.0496 |
| scribe | deepseek-flash | deepseek | 1 | 54 | 57193 | 22094 | 0.0326 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 66618 | 5359 | 0.0000 |

Claude on the review(s): **$3.3536**.
Claude's usage windows these calls counted against:
- `seven_day`, resets 2026-12-11 19:00 +0100: 11 calls, $14.06 so far; last answer `allowed_warning` (isUsingOverage False, overageEnabled True, overageResetsAt 1798761600, overageStatus allowed, surpassedThreshold 0.75, utilization 0.91); of that, this ticket: 2 calls, $3.35

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 22:34:26 |  |
| gates run 1 | 22:52:44 | 163 s (mutation 65 s) |
| review run 1 | 22:57:10 | 261 s |
| approval | 22:57:10 |  |
| scribe done | 23:06:47 |  |

Before the first gates run (triage, plan, implementation): 935 s. Whole ticket: 1940 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/filepage.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 14; lint True; pass_to_pass True
- Mutation (stryker): killed 62, survived 8, timeout 0, no tests 6, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/main.js:470 `if (isBusy()) discardFile();` -> `true` ACs ['AC8']
- src/main.js:473 `if (!closeButton.hidden) discardFile();` -> `true` ACs ['AC7']
- tools/build-release.mjs:70 `const info = lstatSync(source, { throwIfNoEntry: false });` -> `{}` ACs ['AC11', 'AC2', 'AC3', 'AC4']
- tools/build-release.mjs:70 `const info = lstatSync(source, { throwIfNoEntry: false });` -> `true` ACs ['AC11', 'AC2', 'AC3', 'AC4']
- tools/build-release.mjs:71 `if (!info) return;` -> `false` ACs ['AC11', 'AC2', 'AC3', 'AC4']
- tools/build-release.mjs:72 `if (!info.isDirectory()) throw new Error(`Not a source directory: ${di` -> `false` ACs ['AC11', 'AC2', 'AC3', 'AC4']
- tools/build-release.mjs:78 `if (!entry.isFile()) throw new Error(`Not a regular source file: ${pat` -> `false` ACs ['AC11', 'AC2', 'AC3', 'AC4']
- tools/build-release.mjs:101 `if (missing.size) throw new Error(`Missing source files: ${[...missing` -> `false` ACs ['AC11', 'AC2', 'AC3', 'AC4']
- Host copies the review read: commit `5cc4ec19ebfe`, design sha256 `d343a7347b83`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 75] tools/build-release.mjs:77 The builder's two refusal messages differ from the ones design section 84 gives. An unlisted file throws `Unexpected source file: <path>` instead of `Not in the

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `cff6c41bf7`: **1175/1184** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-caps.test.js | 20 | 20 |  |
| acc-check.test.js | 9 | 9 |  |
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
| acc-resend.test.js | 13 | 13 |  |
| acc-restart.test.js | 6 | 6 |  |
| acc-review-small.test.js | 1 | 10 |  |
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

Host copies from commit `5cc4ec19ebfe`: 84 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filepage.test.js > more than one file: the page says it reads one at a time, and reads nothing`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-keep.test.js > Close file keeps the worker: the next file goes to the same one`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-list-pages.test.js > FXL-73 the session notes and rules under the table stay whole on every page of sessions`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-source-checks.test.js > the four modules pass the same checks`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-review-small.test.js > a BusinessMessageReject or a News that names two orders leaves them two orders` (fail)
- `test/acc-review-small.test.js > a quote that is never closed joins nothing: its line and the lines after it are rows as before` (fail)
- `test/acc-review-small.test.js > a quoted cell that holds a line end is one row` (fail)
- `test/acc-review-small.test.js > in Spanish, and nothing is said when no file is left out or when the name is the same but the file is not` (fail)
- `test/acc-review-small.test.js > rows before and after it keep their numbers, with CRLF, three lines, doubled quotes and a quote closed mid-line` (fail)
- `test/acc-review-small.test.js > the note goes with the file, and a change of language says it in the new language` (fail)
- `test/acc-review-small.test.js > the same ExecID again with another state: the order keeps the state of the report that was counted` (fail)
- `test/acc-review-small.test.js > the same file chosen twice: it is read once and the note names it` (fail)
- `test/acc-review-small.test.js > two Logouts between X and X whose SubIDs are swapped are one each way, and the session ends cleanly` (fail)

Newly passing: 12. No regressions.
