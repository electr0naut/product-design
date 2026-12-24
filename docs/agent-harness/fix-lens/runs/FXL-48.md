# FXL-48: evidence

Patch: `FXL-48.patch` (`git format-patch 883d48d..658ea36` of the trusted repo).
```
658ea36 FXL-48: Report late heartbeats and link test requests
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 14 | 167354 | 10710 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 16 | 148183 | 7689 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 10 | 142141 | 101700 | 0.0847 |
| scribe | deepseek-flash | deepseek | 1 | 47 | 61094 | 30107 | 0.0364 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 10 | 34253 | 4114 | 0.0000 |

Claude on the review(s): **$2.0541**.

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 17:09:14 |  |
| gates run 1 | 17:21:08 | 92 s (mutation 66 s) |
| review run 1 | 17:31:27 | 613 s |
| approval | 17:31:27 |  |
| scribe done | 17:35:51 |  |

Before the first gates run (triage, plan, implementation): 622 s. Whole ticket: 1597 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/readers.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 20; lint True; pass_to_pass True
- Mutation (stryker): killed 174, survived 3, timeout 0, no tests 0, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/timeline.js:89 `const match = /^(\d{4})(\d{2})(\d{2})-(\d{2}:\d{2}:\d{2})(\.\d{3})?(?!` -> `/(\d{4})(\d{2})(\d{2})-(\d{2}:\d{2}:\d{2})(\.\d{3}` ACs ['AC0', 'AC1', 'AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/timeline.js:112 `if (interval === null || ms === null || !previous || previous.ms === n` -> `false` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']
- src/timeline.js:245 `} else if (type === '0') {` -> `true` ACs ['AC0', 'AC1', 'AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- Host copies the review read: commit `1a1084a47d31`, design sha256 `383b28c67799`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 80] src/timeline.js:115 When the late message has no SenderCompID (49), the HeartbeatLate detail puts the word "null" where the sender goes. `common.sender` is `value(49)`, which is nu

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `658ea3623d`: **665/707** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-core-facts.test.js | 13 | 13 |  |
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
| acc-order-story.test.js | 12 | 12 |  |
| acc-orders.test.js | 10 | 10 |  |
| acc-page.test.js | 5 | 5 |  |
| acc-pager.test.js | 24 | 24 |  |
| acc-paging.test.js | 14 | 14 |  |
| acc-parties.test.js | 17 | 17 |  |
| acc-performance.test.js | 2 | 2 |  |
| acc-pick.test.js | 11 | 11 |  |
| acc-presentation.test.js | 21 | 21 |  |
| acc-reader-page.test.js | 20 | 20 |  |
| acc-readers.test.js | 12 | 12 |  |
| acc-rejects.test.js | 1 | 13 |  |
| acc-repeats.test.js | 16 | 16 |  |
| acc-resend.test.js | 13 | 13 |  |
| acc-restart.test.js | 6 | 6 |  |
| acc-sequence.test.js | 14 | 15 |  |
| acc-session-end.test.js | 1 | 19 |  |
| acc-sessions-page.test.js | 15 | 16 |  |
| acc-sessions-step4-page.test.js | 1 | 11 |  |
| acc-sessions.test.js | 16 | 16 |  |
| acc-single-byte.test.js | 9 | 9 |  |
| acc-structure.test.js | 11 | 11 |  |
| acc-summary.test.js | 18 | 18 |  |
| acc-timeline.test.js | 13 | 13 |  |
| acc-trades.test.js | 14 | 14 |  |
| acc-values.test.js | 15 | 15 |  |

Hidden files expected to pass in full once FXL-48 has landed:
- `acc-heartbeats.test.js`: 39 of 39 pass, met

Host copies from commit `1a1084a47d31`: 49 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-rejects.test.js > a BusinessReject: the message, the message type, the reason and the text` (fail)
- `test/acc-rejects.test.js > a RefSeqNum that is not digits only names nothing` (fail)
- `test/acc-rejects.test.js > a SessionReject: the message, the tag with its name, the reason and the text` (fail)
- `test/acc-rejects.test.js > a number nobody carried is said so, written as an integer` (fail)
- `test/acc-rejects.test.js > a reject that is a repeat names nothing; only rejects have refNumber` (fail)
- `test/acc-rejects.test.js > each part is there only when its tag is there and not empty` (fail)
- `test/acc-rejects.test.js > names and meanings are those of the reject's own version` (fail)
- `test/acc-rejects.test.js > the first message that carried a number is the one named` (fail)
- `test/acc-rejects.test.js > the name is that of the message's own event, or its MsgType when it has none` (fail)
- `test/acc-rejects.test.js > the number is looked up in the other direction of the reject's own session` (fail)
- `test/acc-rejects.test.js > the numbers are those carried when the reject is read: since the last return to 1, and not later ones` (fail)
- `test/acc-rejects.test.js > what the dictionary does not know is written as it came` (fail)
- `test/acc-sequence.test.js > a Logon that returns the numbers to 1 also forgets the numbers carried` (fail)
- `test/acc-session-end.test.js > ResetSeqNumFlag: the numbers are back to 1 whatever the number, and the flag is named` (fail)
- `test/acc-session-end.test.js > a Logon marked as a possible duplicate does not take the numbers back to 1` (fail)
- `test/acc-session-end.test.js > a Logout from one side is enough for the restart not to be without a Logout` (fail)
- `test/acc-session-end.test.js > a Logout's detail is its Text, when it has one` (fail)
- `test/acc-session-end.test.js > a new Logon after the Logouts is a restart; its answer is not` (fail)
- `test/acc-session-end.test.js > a restart after a message that is not a Logout: RestartWithoutLogout, right before the Logon` (fail)
- `test/acc-session-end.test.js > a restart that is the first message of its direction has no expected number to compare with` (fail)
- `test/acc-session-end.test.js > cleanEnd is per session` (fail)
- `test/acc-session-end.test.js > cleanEnd: a copy of an earlier message after the Logouts does not spoil it` (fail)
- `test/acc-session-end.test.js > cleanEnd: both directions have messages and the last of each is a Logout` (fail)
- `test/acc-session-end.test.js > daily reset looks at the message before it on the session, of either direction` (fail)
- `test/acc-session-end.test.js > daily reset: back to 1 on a later date than the message before it` (fail)
- `test/acc-session-end.test.js > numbers continued, and numbers that went somewhere else` (fail)
- `test/acc-session-end.test.js > repeats take no part: a copied Logon or Logout has no detail, counts nothing and is nobody's message before` (fail)
- `test/acc-session-end.test.js > restarts are counted per session, and another session's Logon in between changes nothing` (fail)
- `test/acc-session-end.test.js > three Logons in a row: first, reply, restart; a fourth answers the third` (fail)
- `test/acc-session-end.test.js > two Logons in a row from one side: the second is a restart` (fail)
- `test/acc-session-end.test.js > with a sequence event too, the order is: sequence event, RestartWithoutLogout, Logon` (fail)
- `test/acc-sessions-page.test.js > the sessions panel is the last element of #summary: a table with one row per session` (fail)
- `test/acc-sessions-step4-page.test.js > a clean end is the word clean, after the button and the version; no clean end, no word` (fail)
- `test/acc-sessions-step4-page.test.js > a session with a note has it after the table: the button's text, a colon and the note` (fail)
- `test/acc-sessions-step4-page.test.js > main.js: pasting a log with a silence and no Logouts shows the warning, the count and no clean end` (fail)
- `test/acc-sessions-step4-page.test.js > notes stand in session order, before the rule of the pair` (fail)
- `test/acc-sessions-step4-page.test.js > styles.css: the warn badge uses the warning colours it already has, and no new colour comes in` (fail)
- `test/acc-sessions-step4-page.test.js > the log used here: one clean session without a note, one with a note and no clean end` (fail)
- `test/acc-sessions-step4-page.test.js > the notes and the clean end are those of the whole log, whatever is filtered or chosen` (fail)
- `test/acc-sessions-step4-page.test.js > values from the log never reach markup or a class` (fail)
- `test/acc-sessions-step4-page.test.js > warn follows the event, not its text: a TestRequest is warned only by the exact detail` (fail)
- `test/acc-sessions-step4-page.test.js > warn: a late heartbeat, a restart without a Logout and a TestRequest nobody answered` (fail)

Newly passing: 43. **REGRESSIONS (passed before, not now): `test/acc-sequence.test.js > a Logon that returns the numbers to 1 also forgets the numbers carried`, `test/acc-sessions-page.test.js > the sessions panel is the last element of #summary: a table with one row per session`**

**The queue holds** (hidden regression). Nothing after FXL-48 starts until a `release` decision for FXL-48 (or for a `hold before` card).
