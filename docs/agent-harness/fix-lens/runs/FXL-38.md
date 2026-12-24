# FXL-38: evidence

Patch: `FXL-38.patch` (`git format-patch cb0e293..b5dc14e` of the trusted repo).
```
b5dc14e FXL-38 Infer FIX sessions and expose analysis membership
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 18 | 166162 | 12219 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 11 | 111639 | 7416 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 5 | 12684 | 103506 | 0.0647 |
| scribe | deepseek-flash | deepseek | 1 | 44 | 43209 | 20695 | 0.0261 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 9 | 68269 | 4436 | 0.0000 |

Claude on the review(s): **$1.0298**.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/analyse.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 20; lint True; pass_to_pass True
- Mutation (stryker): killed 188, survived 0, timeout 0, no tests 0, unrun 0, static (not measured) 2; incomplete: False; error: None
- Survivors (up to 12):
none
- Host copies the review read: commit `17a3f4aa60cc`, design sha256 `3497d0432553`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 60] src/sessions.js:110 AC8 requires every message to have direction `ab` when both CompIDs are equal, but for a split pair the code compares full sender ends (`senderKey === firstSend

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `b5dc14e36d`: **481/543** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-decode.test.js | 5 | 5 |  |
| acc-delimiters.test.js | 14 | 14 |  |
| acc-dictionary.test.js | 5 | 5 |  |
| acc-events.test.js | 10 | 10 |  |
| acc-executions.test.js | 15 | 15 |  |
| acc-filters.test.js | 8 | 8 |  |
| acc-findings-page.test.js | 21 | 21 |  |
| acc-findings.test.js | 39 | 39 |  |
| acc-framing-rules.test.js | 10 | 10 |  |
| acc-framing.test.js | 8 | 8 |  |
| acc-group-findings.test.js | 13 | 13 |  |
| acc-groups-page.test.js | 10 | 10 |  |
| acc-groups.test.js | 24 | 24 |  |
| acc-headless.test.js | 10 | 10 |  |
| acc-leftout-cancelled.test.js | 7 | 7 |  |
| acc-leftout.test.js | 50 | 50 |  |
| acc-limits.test.js | 4 | 4 |  |
| acc-order-story.test.js | 12 | 12 |  |
| acc-orders.test.js | 10 | 10 |  |
| acc-page.test.js | 5 | 5 |  |
| acc-pager.test.js | 22 | 24 |  |
| acc-paging.test.js | 14 | 14 |  |
| acc-parties.test.js | 17 | 17 |  |
| acc-performance.test.js | 2 | 2 |  |
| acc-pick.test.js | 11 | 11 |  |
| acc-presentation.test.js | 21 | 21 |  |
| acc-repeats.test.js | 0 | 16 |  |
| acc-resend.test.js | 0 | 13 |  |
| acc-restart.test.js | 6 | 6 |  |
| acc-sequence.test.js | 0 | 15 |  |
| acc-sessions-page.test.js | 1 | 16 |  |
| acc-sessions.test.js | 16 | 16 |  |
| acc-single-byte.test.js | 9 | 9 |  |
| acc-structure.test.js | 11 | 11 |  |
| acc-summary.test.js | 18 | 18 |  |
| acc-timeline.test.js | 13 | 13 |  |
| acc-trades.test.js | 13 | 14 |  |
| acc-values.test.js | 15 | 15 |  |

Hidden files expected to pass in full once FXL-38 has landed:
- `acc-sessions.test.js`: 16 of 16 pass, met

Host copies from commit `17a3f4aa60cc`: 40 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-pager.test.js > the two pagers: in #summary after the filters and before the sessions panel, last in #decode after the cards` (fail)
- `test/acc-pager.test.js > with an order selected the pages run over its messages; the banner and the sessions panel are the same on every page` (fail)
- `test/acc-repeats.test.js > a copy must be the same in every field: another time, another checksum or another direction is another message` (fail)
- `test/acc-repeats.test.js > a log that holds every message twice reads like the log once` (fail)
- `test/acc-repeats.test.js > a message with no event of its own can be a repeat too` (fail)
- `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before` (fail)
- `test/acc-repeats.test.js > a repeated fill is one fill, also when it has no ExecID; a resent fill whose original is not in the log counts` (fail)
- `test/acc-repeats.test.js > a repeated order is one order in the trading summary (FL-08)` (fail)
- `test/acc-repeats.test.js > a repeated trade cancel or correction is not applied or counted twice` (fail)
- `test/acc-repeats.test.js > a resent message repeats the message that carried its number, when that has the same MsgType` (fail)
- `test/acc-repeats.test.js > an identical copy is not among the numbers carried, so a later resend repeats the first message` (fail)
- `test/acc-repeats.test.js > an identical second copy of a message repeats the first and takes no part in the sequence numbers` (fail)
- `test/acc-repeats.test.js > every decoded message has repeats, null when it repeats nothing` (fail)
- `test/acc-repeats.test.js > restart: ResetSeqNumFlag still restarts, with or without the number 1` (fail)
- `test/acc-repeats.test.js > restart: a gap after a Logon numbered 1 without ResetSeqNumFlag is found` (fail)
- `test/acc-repeats.test.js > restart: a second restart is followed too` (fail)
- `test/acc-repeats.test.js > restart: the same on FIX 4.2` (fail)
- `test/acc-repeats.test.js > restart: when the other side answers with its own Logon numbered 1, both directions restart` (fail)
- `test/acc-resend.test.js > 999999 means to the latest on FIX.4.2 only` (fail)
- `test/acc-resend.test.js > EndSeqNo 0 means to the latest: the highest number the other side had sent before the request` (fail)
- `test/acc-resend.test.js > a GapFill fills from its own number to one below NewSeqNo, cut at the end of the range` (fail)
- `test/acc-resend.test.js > a number that is both resent and gap-filled counts as resent` (fail)
- `test/acc-resend.test.js > a range that cannot be read` (fail)
- `test/acc-resend.test.js > a repeated ResendRequest is not matched, and a huge range costs nothing` (fail)
- `test/acc-resend.test.js > a request answered in full by resent messages` (fail)
- `test/acc-resend.test.js > a request nobody answers, and a request for one number` (fail)
- `test/acc-resend.test.js > answers stop where the other side's numbers return to 1` (fail)
- `test/acc-resend.test.js > each request is matched on its own, and requests of both sides are told apart` (fail)
- `test/acc-resend.test.js > only ResendRequest events have resend, and nothing else in the timeline changes` (fail)
- `test/acc-resend.test.js > only what the other side of the same session sends after the request is an answer` (fail)
- `test/acc-resend.test.js > resent, gap-filled and never answered, each as runs` (fail)
- `test/acc-sequence.test.js > a GapFill above the expected number is itself a gap; one below it changes nothing whatever its NewSeqNo` (fail)
- `test/acc-sequence.test.js > a Logon that returns the numbers to 1 also forgets the numbers carried` (fail)
- `test/acc-sequence.test.js > a PossDup message above the expected number is a gap and takes the number` (fail)
- `test/acc-sequence.test.js > a PossDup message whose number the log has not shown is Resent but repeats nothing` (fail)
- `test/acc-sequence.test.js > a PossDup message with a lower number is Resent and changes nothing; its own event says which message it repeats (AC-079)` (fail)
- `test/acc-sequence.test.js > a PossDup message with the expected number takes it (AC-079)` (fail)
- `test/acc-sequence.test.js > a SequenceReset whose NewSeqNo is not above the expected number does not move it, and says so (AC-080)` (fail)
- `test/acc-sequence.test.js > a number below the expected one without PossDupFlag is SequenceTooLow, and the expected number stays (AC-078)` (fail)
- `test/acc-sequence.test.js > a number that is not digits is not checked and makes no sequence event` (fail)
- `test/acc-sequence.test.js > each session counts its gaps, low numbers, resend requests and rejects` (fail)
- `test/acc-sequence.test.js > every event has the same keys, with the id of its session` (fail)
- `test/acc-sequence.test.js > numbers are followed per session: two desks of one pair that each log on do not disturb each other (AC-077)` (fail)
- `test/acc-sequence.test.js > the rule chosen for a pair changes how its numbers are read` (fail)
- `test/acc-sequence.test.js > the same CompIDs on two versions are followed apart` (fail)
- `test/acc-sequence.test.js > timeline(messages) works without the sessions, and takes them as a second argument` (fail)
- `test/acc-sessions-page.test.js > applyFilters keeps the messages of the chosen session, together with the other filters` (fail)
- `test/acc-sessions-page.test.js > main.js: choosing a session narrows the log; Clear filters, the switch and Decode each bring it back` (fail)
- `test/acc-sessions-page.test.js > main.js: the switch reads the pair the other way and back, and Decode forgets the choice` (fail)
- `test/acc-sessions-page.test.js > pressing a session asks for the session filter; pressing the chosen one clears it` (fail)
- `test/acc-sessions-page.test.js > styles.css styles the panel and the chosen row` (fail)
- `test/acc-sessions-page.test.js > the card of a repeat says which message it repeats, right under its head` (fail)
- `test/acc-sessions-page.test.js > the first cell: a button with the two ends, then the version` (fail)
- `test/acc-sessions-page.test.js > the log used here: three sessions, one pair with a rule to show` (fail)
- `test/acc-sessions-page.test.js > the order banner reads its state from the messages that are not repeats (FL-11)` (fail)
- `test/acc-sessions-page.test.js > the rule of a pair: its text and a button for the other rule; none for a pair with one shape` (fail)
- `test/acc-sessions-page.test.js > the sessions panel is the last element of #summary: a table with one row per session` (fail)
- `test/acc-sessions-page.test.js > timeline: SequenceTooLow is drawn like a gap, Resent like a session event, and a repeat says what it repeats` (fail)
- `test/acc-sessions-page.test.js > values from the log never reach a class or markup in the panel` (fail)
- `test/acc-sessions-page.test.js > with a session chosen the log is narrowed to it, and the panel still shows the whole log` (fail)
- `test/acc-sessions-page.test.js > with more than one page the pager stands between the filters and the sessions panel` (fail)
- `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters, then the sessions` (fail)

Newly passing: 17. No regressions.
