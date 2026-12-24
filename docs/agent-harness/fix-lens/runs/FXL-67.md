# FXL-67: evidence

Patch: `FXL-67.patch` (`git format-patch 13b8c1a..3b14097` of the trusted repo).
```
3b14097 FXL-67: Read multiple FIX files as one worker log
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 23 | 232843 | 13447 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 14 | 129392 | 6951 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 16 | 162483 | 135005 | 0.1095 |
| scribe | deepseek-flash | deepseek | 2 | 92 | 109291 | 38031 | 0.0561 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 30263 | 3126 | 0.0000 |

Claude on the review(s): **$1.4063**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-05 00:00 +0100: 1 calls, $1.41 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 1 calls, $1.41

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 18:07:26 |  |
| gates run 1 | 18:24:03 | 158 s |
| review run 1 | 18:36:03 | 714 s |
| approval | 18:36:03 |  |
| scribe done | 19:02:55 |  |

Before the first gates run (triage, plan, implementation): 838 s. Whole ticket: 3329 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/filework.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 13; lint True; pass_to_pass True
- Mutation (None): killed None, survived None, timeout None, no tests None, unrun None; incomplete: None; error: stryker wrote no report (exit 1): Item.execute (file:///srv/lab/agent-harness/deps/fix-lens/node_modules/@stryker-mutator/core/dist/src/concurrent/pool.js:34:28) at async file:///srv/lab/agent-harness/deps/fix-lens/node_modules/@stryker-mutator/core/dist/src/concurrent/pool.js:71:13 { innerError: un
- Survivors (up to 12):
none
- Host copies the review read: commit `e9616f53f313`, design sha256 `cd5f7047bdab`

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
Hidden acceptance suite on trusted main `3b14097f91`: **921/942** pass.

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
| acc-filespage.test.js | 1 | 10 |  |
| acc-filework.test.js | 21 | 21 |  |
| acc-filters.test.js | 8 | 8 |  |
| acc-findings-page.test.js | 21 | 21 |  |
| acc-findings.test.js | 39 | 39 |  |
| acc-framing-rules.test.js | 10 | 10 |  |
| acc-framing.test.js | 8 | 8 |  |
| acc-group-findings.test.js | 13 | 13 |  |
| acc-groups-page.test.js | 10 | 10 |  |
| acc-groups.test.js | 24 | 24 |  |
| acc-gzip.test.js | 0 | 11 |  |
| acc-headless.test.js | 10 | 10 |  |
| acc-heartbeats.test.js | 39 | 39 |  |
| acc-keep.test.js | 6 | 6 |  |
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

Host copies from commit `e9616f53f313`: 68 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-filespage.test.js > Cancel while the set is read again: the worker is ended and the page is empty` (fail)
- `test/acc-filespage.test.js > Close file after several: the list goes with the rest` (fail)
- `test/acc-filespage.test.js > Earlier and Later: the new order goes to the worker, and the set is read again from a new start` (fail)
- `test/acc-filespage.test.js > a damaged gzip file: its words, and a button that reads the other files of the set` (fail)
- `test/acc-filespage.test.js > ready with several files: the list of files in the order read, each with Earlier and Later where it can move` (fail)
- `test/acc-filespage.test.js > session rules are cleared when the order changes, and the page says so; with none, nothing is said` (fail)
- `test/acc-filespage.test.js > several files chosen or dropped: one open with all of them, in the order given, and the set named` (fail)
- `test/acc-filespage.test.js > two files of one name are two choices of the File filter` (fail)
- `test/acc-filespage.test.js > with several files each card names its file and line, and a File filter narrows to one file` (fail)
- `test/acc-gzip.test.js > a damaged gzip file stops the reading and is named, with the number of other files` (fail)
- `test/acc-gzip.test.js > a gzip file shows in every view what the log it holds shows` (fail)
- `test/acc-gzip.test.js > a malformed message of a gzip file is placed in that file` (fail)
- `test/acc-gzip.test.js > a message cut between a gzip file and the next is one message, read again from both` (fail)
- `test/acc-gzip.test.js > a page of a gzip file is read again from what was decompressed, not from the file` (fail)
- `test/acc-gzip.test.js > a small gzip file that expands past 1,073,741,824 bytes is refused while it expands` (fail)
- `test/acc-gzip.test.js > gzip and plain files in one set: ordered by the decompressed first piece and read as one log` (fail)
- `test/acc-gzip.test.js > gzip is known by its first two bytes, not by its name` (fail)
- `test/acc-gzip.test.js > more than 500,000 messages in a gzip file: refused as soon as the limit is passed` (fail)
- `test/acc-gzip.test.js > progress and ready count a gzip file by its size as stored` (fail)
- `test/acc-gzip.test.js > what a gzip file holds is looked at as any file is: a file that is not text is refused` (fail)
- `test/acc-pager.test.js > main.js: picking an order, returning to all messages and decoding again each go back to page 1` (fail)

Newly passing: 17. **REGRESSIONS (passed before, not now): `test/acc-filepage.test.js > more than one file: the page says it reads one at a time, and reads nothing`, `test/acc-pager.test.js > main.js: picking an order, returning to all messages and decoding again each go back to page 1`**

**The queue holds** (hidden regression). Nothing after FXL-67 starts until a `release` decision for FXL-67 (or for a `hold before` card).

**Warning:** the mutation run gave no result; the gates passed without it.
