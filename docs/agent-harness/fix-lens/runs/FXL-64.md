# FXL-64: evidence

Patch: `FXL-64.patch` (`git format-patch c02bdc1..1f47c58` of the trusted repo).
```
1f47c58 FXL-64: Analyse FIX files in an offline worker
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 27 | 233553 | 16174 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 12 | 167815 | 6944 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 35 | 348829 | 293609 | 0.2439 |
| scribe | deepseek-flash | deepseek | 1 | 69 | 55293 | 30001 | 0.0400 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 67922 | 5237 | 0.0000 |

Claude on the review(s): **$1.2866**.
Claude's usage windows these calls counted against:
- `seven_day`, resets 2026-12-04 19:00 +0100: 3 calls, $3.93 so far; last answer `allowed_warning` (isUsingOverage False, overageDisabledReason org_level_disabled, overageEnabled False, overageStatus rejected, surpassedThreshold 0.75, utilization 0.78); of that, this ticket: 1 calls, $1.29

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 18:37:14 |  |
| gates run 1 | 18:53:22 | 156 s |
| review run 1 | 19:19:54 | 576 s |
| approval | 19:19:54 |  |
| scribe done | 19:48:58 |  |

Before the first gates run (triage, plan, implementation): 812 s. Whole ticket: 4303 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/static-checks.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 21; lint True; pass_to_pass True
- Mutation (None): killed None, survived None, timeout None, no tests None, unrun None; incomplete: None; error: stryker wrote no report (exit 1): Item.execute (file:///srv/lab/agent-harness/deps/fix-lens/node_modules/@stryker-mutator/core/dist/src/concurrent/pool.js:34:28) at async file:///srv/lab/agent-harness/deps/fix-lens/node_modules/@stryker-mutator/core/dist/src/concurrent/pool.js:71:13 { innerError: un
- Survivors (up to 12):
none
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
Hidden acceptance suite on trusted main `1f47c58161`: **877/900** pass.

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
| acc-filepage.test.js | 2 | 23 |  |
| acc-filework.test.js | 21 | 21 |  |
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
| acc-order-checks.test.js | 16 | 17 |  |
| acc-order-facts.test.js | 9 | 9 |  |
| acc-order-links.test.js | 7 | 7 |  |
| acc-order-sessions.test.js | 8 | 8 |  |
| acc-order-story.test.js | 12 | 12 |  |
| acc-orderbook.test.js | 23 | 23 |  |
| acc-orders-page.test.js | 16 | 17 |  |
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
| acc-worker.test.js | 3 | 3 |  |

Host copies from commit `70592b922d1d`: 64 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-filepage.test.js > Cancel while a session rule is worked: the same` (fail)
- `test/acc-filepage.test.js > Cancel while reading: the worker is ended and the page is empty again at once; the next file gets a new worker` (fail)
- `test/acc-filepage.test.js > Close file: the page is empty again, what comes late for the closed file is not shown, the next file is read` (fail)
- `test/acc-filepage.test.js > Open a log file opens the file chooser` (fail)
- `test/acc-filepage.test.js > a file chosen: one module worker of the page's own, the file handed to it, the page waiting` (fail)
- `test/acc-filepage.test.js > a file opened while another is being read: the reading is ended and the new file read` (fail)
- `test/acc-filepage.test.js > a file opened while another is shown: the old results go at once and the view starts over` (fail)
- `test/acc-filepage.test.js > a file read by the real file work: every control gives the page the pasted log gives` (fail)
- `test/acc-filepage.test.js > a session rule on a file: the rule goes to the worker, progress shows, and the first page is asked again` (fail)
- `test/acc-filepage.test.js > answers that come late: only the answer to the latest question is drawn` (fail)
- `test/acc-filepage.test.js > dropping: the page shows a frame while a file is dragged over it, and a dropped file is opened` (fail)
- `test/acc-filepage.test.js > failed, and a worker that breaks: the text is shown as it is and the page is empty again` (fail)
- `test/acc-filepage.test.js > more than one file: the page says it reads one at a time, and reads nothing` (fail)
- `test/acc-filepage.test.js > progress: the step, the bytes read of the total, the messages, and the bar` (fail)
- `test/acc-filepage.test.js > ready: the file line gets its messages, progress goes, the first view is asked and drawn` (fail)
- `test/acc-filepage.test.js > refused: the reason is shown as text, nothing of the file is, and the page is free again` (fail)
- `test/acc-filepage.test.js > the name of a file is shown as text` (fail)
- `test/acc-filepage.test.js > the only worker is the page's own module worker, made in main.js; nothing is loaded from elsewhere` (fail)
- `test/acc-filepage.test.js > the page before any file: the button, the line about dropping, and no worker yet` (fail)
- `test/acc-filepage.test.js > the session rules of one file are not carried to the next` (fail)
- `test/acc-filepage.test.js > the theme switch does not take the frame away, nor the frame the theme` (fail)
- `test/acc-order-checks.test.js > 9,000 reports of one order are checked in under 1 second` (fail)
- `test/acc-orders-page.test.js > on the page: the order pager moves the list only; a filter and Decode go back to its first page, a pick does not` (fail)

Newly passing: 26. **REGRESSIONS (passed before, not now): `test/acc-order-checks.test.js > 9,000 reports of one order are checked in under 1 second`, `test/acc-orders-page.test.js > on the page: the order pager moves the list only; a filter and Decode go back to its first page, a pick does not`**

**The queue holds** (hidden regression). Nothing after FXL-64 starts until a `release` decision for FXL-64 (or for a `hold before` card).

**Warning:** the mutation run gave no result; the gates passed without it.
