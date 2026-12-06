# FXL-28: evidence

Patch: `FXL-28.patch` (`git format-patch f4fdb25..0c9eed9` of the trusted repo).
```
0c9eed9 FXL-28 Validate FIX field values
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 18 | 144678 | 6625 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 11 | 118661 | 5713 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 4 | 4733 | 59926 | 0.0369 |
| scribe | deepseek-flash | deepseek | 1 | 27 | 42514 | 14114 | 0.0188 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 67587 | 4972 | 0.0000 |

Claude on the review(s): **$1.0181**.

## Tier, gates, mutation
- Tier: **standard** (no high- or low-risk signal); refuter skipped: False
- Gates: passed **True**; valid tests 15; lint True; pass_to_pass True
- Mutation (stryker): killed 138, survived 13, timeout 0, no tests 10, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/validate.js:6 `return typeof value === 'string' && decimal.test(value);` -> `true` ACs ['AC0', 'AC1']
- src/validate.js:10 `const match = /^([0-9]{4})([0-9]{2})([0-9]{2})$/.exec(value);` -> `/([0-9]{4})([0-9]{2})([0-9]{2})$/` ACs ['AC4', 'AC5']
- src/validate.js:15 `return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]` -> `true` ACs ['AC4', 'AC5']
- src/validate.js:15 `return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]` -> `month >= 1 || month <= 12` ACs ['AC4', 'AC5']
- src/validate.js:15 `return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]` -> `true` ACs ['AC4', 'AC5']
- src/validate.js:15 `return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]` -> `month > 1` ACs ['AC4', 'AC5']
- src/validate.js:15 `return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]` -> `true` ACs ['AC4', 'AC5']
- src/validate.js:15 `return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]` -> `month < 12` ACs ['AC4', 'AC5']
- src/validate.js:15 `return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]` -> `day > 1` ACs ['AC4', 'AC5']
- src/validate.js:25 `return /^-?[0-9]+$/.test(value);` -> `/^-?[0-9]$/` ACs ['AC0', 'AC2']
- src/validate.js:37 `return value !== ' ' && /^.$/u.test(value);` -> `true` ACs ['AC3']
- src/validate.js:37 `return value !== ' ' && /^.$/u.test(value);` -> `""` ACs ['AC3']
- Host copies the review read: commit `0ba188e70a46`, design sha256 `5a8b2a0fa2af`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [high, conf 88] test/validate.test.js:51 The new test asserts that FIX 4.2 MsgSeqNum 34 and BodyLength 9 accept '-1' (the same expectation appears at line 24), but AC2 defines tag 34 as SeqNum and tag 

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `0c9eed9ac9`: **304/357** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 4 | 4 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-decode.test.js | 5 | 5 |  |
| acc-delimiters.test.js | 14 | 14 |  |
| acc-dictionary.test.js | 5 | 5 |  |
| acc-events.test.js | 11 | 11 |  |
| acc-executions.test.js | 15 | 15 |  |
| acc-filters.test.js | 8 | 8 |  |
| acc-findings-page.test.js | 0 | 21 |  |
| acc-findings.test.js | 2 | 9 |  |
| acc-framing-rules.test.js | 10 | 10 |  |
| acc-framing.test.js | 8 | 8 |  |
| acc-headless.test.js | 3 | 10 |  |
| acc-leftout.test.js | 0 | 16 |  |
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
| acc-restart.test.js | 11 | 11 |  |
| acc-single-byte.test.js | 9 | 9 |  |
| acc-structure.test.js | 11 | 11 |  |
| acc-summary.test.js | 18 | 18 |  |
| acc-timeline.test.js | 14 | 14 |  |
| acc-trades.test.js | 14 | 14 |  |
| acc-values.test.js | 13 | 15 |  |

Hidden files expected to pass in full once FXL-28 has landed:
- `acc-values.test.js`: 13 of 15 pass, **NOT MET**
  - `test/acc-values.test.js > char and Boolean` (fail)
  - `test/acc-values.test.js > no row is left out of the tests above` (fail)

Host copies from commit `0ba188e70a46`: 31 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-check.test.js > bad tags`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-timeline.test.js > event keys`

Failing hidden tests, by name:
- `test/acc-findings-page.test.js > a card with findings lists them between its head and its field table, one item each, in order` (fail)
- `test/acc-findings-page.test.js > a card without findings is as before: no list and no marked row` (fail)
- `test/acc-findings-page.test.js > a log with no message that has a finding: the filter gives the no-match text, not an error` (fail)
- `test/acc-findings-page.test.js > a message decoded without findings (no findings key) draws as one with none` (fail)
- `test/acc-findings-page.test.js > applyFilters: findings true keeps only the messages with a finding` (fail)
- `test/acc-findings-page.test.js > applyFilters: the account filter brings the whole order, the findings filter then keeps only its messages with a finding` (fail)
- `test/acc-findings-page.test.js > changing the box calls setFilter with findings and true, or null` (fail)
- `test/acc-findings-page.test.js > main.js: Clear filters and Decode both clear the findings filter` (fail)
- `test/acc-findings-page.test.js > main.js: ticking the box goes back to page 1` (fail)
- `test/acc-findings-page.test.js > main.js: ticking the box narrows the log, the box stays ticked, unticking brings every message back` (fail)
- `test/acc-findings-page.test.js > no note when nothing is left out, and the note follows the messages shown` (fail)
- `test/acc-findings-page.test.js > the filter panel: the five filters, then the findings checkbox with its text` (fail)
- `test/acc-findings-page.test.js > the findings filter and a picked order narrow together` (fail)
- `test/acc-findings-page.test.js > the left-out note stands after the other notes of the trading summary` (fail)
- `test/acc-findings-page.test.js > the log used here: seven messages, one malformed, four with the findings listed above` (fail)
- `test/acc-findings-page.test.js > the note with several left out, with an unmatched note, and with no row at all` (fail)
- `test/acc-findings-page.test.js > the number is written the same for none, one and many` (fail)
- `test/acc-findings-page.test.js > the row of each field that a finding points to is marked, and no other` (fail)
- `test/acc-findings-page.test.js > the summary strip ends with the number of messages with findings, and it is not a .stat` (fail)
- `test/acc-findings-page.test.js > when the log is narrowed the number counts the messages shown` (fail)
- `test/acc-findings-page.test.js > with the findings filter set: the box is ticked, the log is narrowed and Clear filters is offered` (fail)
- `test/acc-findings.test.js > FIX.4.1: an unsupported version has no findings` (fail)
- `test/acc-findings.test.js > FIX.4.2: Symbol and HandlInst are required in FIX 4.2` (fail)
- `test/acc-findings.test.js > FIX.4.2: a FIX 4.4 MsgType in FIX 4.2` (fail)
- `test/acc-findings.test.js > FIX.4.2: a FIX 4.4 tag in a FIX 4.2 message` (fail)
- `test/acc-findings.test.js > FIX.4.2: a clean FIX 4.2 NewOrderSingle has no findings` (fail)
- `test/acc-findings.test.js > FIX.4.2: a multiple-value field with two spaces` (fail)
- `test/acc-findings.test.js > FIX.4.2: an ExecutionReport of FIX 4.2 with nothing but its header` (fail)
- `test/acc-findings.test.js > FIX.4.2: the same in FIX 4.2` (fail)
- `test/acc-findings.test.js > FIX.4.4: Symbol and OrderQty are not marked required in FIX 4.4` (fail)
- `test/acc-findings.test.js > FIX.4.4: a MsgType the version does not define` (fail)
- `test/acc-findings.test.js > FIX.4.4: a clean FIX 4.4 NewOrderSingle has no findings` (fail)
- `test/acc-findings.test.js > FIX.4.4: a clean Logon has no findings` (fail)
- `test/acc-findings.test.js > FIX.4.4: a count field twice is a duplicate` (fail)
- `test/acc-findings.test.js > FIX.4.4: a group member in a message that has no such group` (fail)
- `test/acc-findings.test.js > FIX.4.4: a header group` (fail)
- `test/acc-findings.test.js > FIX.4.4: a multiple-value field with good values` (fail)
- `test/acc-findings.test.js > FIX.4.4: a required field with an empty value is not missing` (fail)
- `test/acc-findings.test.js > FIX.4.4: a second MsgType is a duplicate and the first one counts` (fail)
- `test/acc-findings.test.js > FIX.4.4: a tag of another message, a tag of the other version, a tag nobody knows` (fail)
- `test/acc-findings.test.js > FIX.4.4: a tag twice, and three times` (fail)
- `test/acc-findings.test.js > FIX.4.4: an ExecutionReport with nothing but its header` (fail)
- `test/acc-findings.test.js > FIX.4.4: an empty user-defined tag still has no value` (fail)
- `test/acc-findings.test.js > FIX.4.4: nested group members repeat without a finding` (fail)
- `test/acc-findings.test.js > FIX.4.4: required fields that are missing, in the order of the definition` (fail)
- `test/acc-findings.test.js > FIX.4.4: the edges of the user-defined ranges` (fail)
- `test/acc-findings.test.js > FIX.4.4: the finding of the place comes before the finding of the value` (fail)
- `test/acc-findings.test.js > FIX.4.4: the members of a group repeat without a finding` (fail)
- `test/acc-findings.test.js > FIX.4.4: trailer fields` (fail)
- `test/acc-findings.test.js > FIX.4.4: user-defined tags are never duplicates or undefined` (fail)
- `test/acc-findings.test.js > FIX.4.4: values checked inside a group too` (fail)
- `test/acc-findings.test.js > FIX.4.4: values that are not in their code sets` (fail)
- `test/acc-findings.test.js > FIX.4.4: wrong forms` (fail)
- `test/acc-findings.test.js > a finding is rule, tag, index and text, and nothing else` (fail)
- `test/acc-findings.test.js > a malformed message has no findings and stays an error` (fail)
- `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()` (fail)
- `test/acc-findings.test.js > findings never change validity, the timeline, the orders or the trading summary (AC-063)` (fail)
- `test/acc-findings.test.js > the meaning of a multiple-value field is the meaning of each value (AC-067, FL-14)` (fail)
- `test/acc-findings.test.js > validate over 10,000 messages finishes in under half a second (TR-005)` (fail)
- `test/acc-headless.test.js > MsgType may be the first thing on the line` (fail)
- `test/acc-headless.test.js > each of the four delimiter forms, with and without the last delimiter, with text before and spaces after` (fail)
- `test/acc-headless.test.js > headless lines count towards the limit of 10,000 messages` (fail)
- `test/acc-headless.test.js > messages are numbered in the order of the log, headless lines included` (fail)
- `test/acc-headless.test.js > one character of 8=FIX damaged` (fail)
- `test/acc-headless.test.js > the candidate is the whole line and has no fields` (fail)
- `test/acc-headless.test.js > the fixture of FL-12: the order without BeginString is the second message, malformed` (fail)
- `test/acc-leftout.test.js > 10,000 reports, one in four left out, in under 1 second` (fail)
- `test/acc-leftout.test.js > FIX 4.2: fills and corrections by ExecTransType and ExecType` (fail)
- `test/acc-leftout.test.js > a correction that is left out changes nothing, is counted, and is not unmatched` (fail)
- `test/acc-leftout.test.js > a fill with LastPx +100 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx - is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx -. is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx . is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 0b11 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 0o17 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 0x10 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 1,000 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 1.2.3 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 10- is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 1E3 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 1_000 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx 1e3 is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx Infinity is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx NaN is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx abc is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastPx ١٠ is left out whole, not counted as a fill without a price` (fail)
- `test/acc-leftout.test.js > a fill with LastQty +100 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty - is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty -. is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty . is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 0b11 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 0o17 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 0x10 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 1,000 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 1.2.3 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 10- is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 1E3 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 1_000 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty 1e3 is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty Infinity is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty NaN is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty abc is left out and counted` (fail)
- `test/acc-leftout.test.js > a fill with LastQty ١٠ is left out and counted` (fail)
- `test/acc-leftout.test.js > a left-out correction that names no execution in the log is unmatched as well, and makes no execution` (fail)
- `test/acc-leftout.test.js > a left-out fill is not remembered: a cancel that names it is unmatched` (fail)
- `test/acc-leftout.test.js > a left-out report sent again is counted each time` (fail)
- `test/acc-leftout.test.js > a message of an unsupported version is not counted` (fail)
- `test/acc-leftout.test.js > a trade cancel is never left out, whatever its LastQty and LastPx` (fail)
- `test/acc-leftout.test.js > a value with spaces round it is not a number` (fail)
- `test/acc-leftout.test.js > an OrderQty that is not a plain decimal adds nothing and is not counted as left out` (fail)
- `test/acc-leftout.test.js > an empty or missing LastPx gives a fill without a price, not a left-out one` (fail)
- `test/acc-leftout.test.js > an empty or missing LastQty, a zero and a negative one make no execution and are not counted as left out` (fail)
- `test/acc-leftout.test.js > only fills and corrections are counted: other reports and other messages are not` (fail)
- `test/acc-leftout.test.js > plain decimal forms still count: a trailing point, a leading point, leading zeros, a negative price` (fail)
- `test/acc-leftout.test.js > the count follows the messages shown, like the rest of the summary` (fail)
- `test/acc-leftout.test.js > the result of tradeSummary keeps its two keys, and the count is a whole number` (fail)
- `test/acc-values.test.js > char and Boolean` (fail)
- `test/acc-values.test.js > no row is left out of the tests above` (fail)

Newly passing: 15. No regressions.

**The queue holds** (expected hidden tests not passing: acc-values.test.js 13 of 15). Nothing after FXL-28 starts until a `release` decision for FXL-28 (or for a `hold before` card).
