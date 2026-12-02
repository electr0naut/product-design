# FXL-65: evidence

Patch: `FXL-65.patch` (`git format-patch 1f47c58..247a115` of the trusted repo).
```
247a115 FXL-65: preserve the one-argument source audit
850e2fe FXL-65: open FIX log files from the page
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 2 | 40 | 367458 | 22332 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 10 | 110929 | 6406 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 20 | 202893 | 142354 | 0.1208 |
| scribe | deepseek-flash | deepseek | 1 | 56 | 66846 | 25946 | 0.0367 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 6 | 33393 | 3661 | 0.0000 |

Claude on the review(s): **$8.4582**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-02 21:40 +0100: 5 calls, $5.37 so far; last answer `allowed_warning` (isUsingOverage False, overageDisabledReason org_level_disabled, overageEnabled False, overageStatus rejected, surpassedThreshold 0.9, utilization 0.99); of that, this ticket: 4 calls, $4.23
- `seven_day`, resets 2026-12-04 19:00 +0100: 7 calls, $8.16 so far; last answer `allowed_warning` (isUsingOverage False, overageDisabledReason org_level_disabled, overageEnabled False, overageStatus rejected, surpassedThreshold 0.75, utilization 0.82); of that, this ticket: 4 calls, $4.23

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 19:58:10 |  |
| gates run 1 | 20:13:35 | 124 s |
| review run 1 | 20:24:06 | 625 s |
| gates run 2 | 20:29:59 | 123 s |
| gates run 3 | 20:59:09 | 124 s |
| review run 2 | 21:05:44 | 389 s |
| approval | 21:05:44 |  |
| scribe done | 21:12:10 |  |

Before the first gates run (triage, plan, implementation): 801 s. Whole ticket: 4439 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/static-checks.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 16; lint True; pass_to_pass True
- Mutation (None): killed None, survived None, timeout None, no tests None, unrun None; incomplete: None; error: stryker wrote no report (exit 1): Item.execute (file:///srv/lab/agent-harness/deps/fix-lens/node_modules/@stryker-mutator/core/dist/src/concurrent/pool.js:34:28) at async file:///srv/lab/agent-harness/deps/fix-lens/node_modules/@stryker-mutator/core/dist/src/concurrent/pool.js:71:13 { innerError: un
- Survivors (up to 12):
none
- Host copies the review read: commit `5f5fc3466592`, design sha256 `047d3e0045b3`

## Reviews that led to a fix pass
### review 1 (cost $4.231, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': ['F2']})
- F1 [high, conf 75] tools/audit-source.mjs:28 The worker exception is only skipped when the caller passes the path 'src/main.js' as a new second argument. The existing one-argument call `auditSource(source)` now fails on the delivered src/main.js
- F2 [medium, conf 60] src/main.js:254 Close file calls endWorker(), which terminates the worker. The design keeps the worker until the page itself is closed or Cancel is pressed. The ticket gives Close file only the empty state and the dr
- F1: proven=True (AssertionError: assertion failed) test `test/audit-source-one-arg.test.js > delivered src/main.js passes the one-argument source audit`


## Findings and proofs (final review)
Findings:
- F1 [high, conf 70] src/main.js:254 Close file ends the worker with terminate(). The design says the worker is kept until the page is closed or Cancel is pressed. The ticket gives a new worker onl
- F2 [medium, conf 60] src/main.js:227 Opening a file while another is shown ends the worker whenever a view question is still unanswered (outstanding.size > 0). The ticket ends the worker only when 
- F3 [medium, conf 55] src/main.js:201 A `failed` answer ends the worker whenever view questions are outstanding. The ticket ends the worker only after an `error` event. For `failed` it says only tha

Proofs:
- F1: proven=None (budget) test `None`

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1', 'F2', 'F3']}

## Fix pass
pass 1 (review)

## Hidden acceptance suite
Hidden acceptance suite on trusted main `247a115f72`: **895/900** pass.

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
| acc-filepage.test.js | 22 | 23 |  |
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
| acc-order-checks.test.js | 17 | 17 |  |
| acc-order-facts.test.js | 9 | 9 |  |
| acc-order-links.test.js | 7 | 7 |  |
| acc-order-sessions.test.js | 8 | 8 |  |
| acc-order-story.test.js | 12 | 12 |  |
| acc-orderbook.test.js | 23 | 23 |  |
| acc-orders-page.test.js | 16 | 17 |  |
| acc-orders.test.js | 10 | 10 |  |
| acc-page.test.js | 5 | 5 |  |
| acc-pager.test.js | 23 | 24 |  |
| acc-paging.test.js | 14 | 14 |  |
| acc-parties.test.js | 17 | 17 |  |
| acc-performance.test.js | 1 | 2 |  |
| acc-pick.test.js | 10 | 10 |  |
| acc-pieces.test.js | 25 | 26 |  |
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

Host copies from commit `5f5fc3466592`: 64 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-filepage.test.js > Cancel while a session rule is worked: the same` (fail)
- `test/acc-orders-page.test.js > the list is paged on its own: 200 orders a page, a pager after the table, and setOrderPage` (fail)
- `test/acc-pager.test.js > main.js: choosing, changing and clearing a filter each go back to page 1` (fail)
- `test/acc-performance.test.js > 10,000 messages padded to just under 10,485,760 bytes: analyse under 5 seconds` (fail)
- `test/acc-pieces.test.js > a piece of the full size with 20,000 messages is framed in good time` (fail)

Newly passing: 20. **REGRESSIONS (passed before, not now): `test/acc-orders-page.test.js > the list is paged on its own: 200 orders a page, a pager after the table, and setOrderPage`, `test/acc-pager.test.js > main.js: choosing, changing and clearing a filter each go back to page 1`, `test/acc-performance.test.js > 10,000 messages padded to just under 10,485,760 bytes: analyse under 5 seconds`, `test/acc-pieces.test.js > a piece of the full size with 20,000 messages is framed in good time`**

**The queue holds** (hidden regression). Nothing after FXL-65 starts until a `release` decision for FXL-65 (or for a `hold before` card).

**Warning:** the mutation run gave no result; the gates passed without it.
