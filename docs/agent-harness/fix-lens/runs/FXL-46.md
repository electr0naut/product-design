# FXL-46: evidence

Patch: `FXL-46.patch` (`git format-patch a8dbe3f..820386e` of the trusted repo).
```
820386e FXL-46 Detect FIX starts at the reader window boundary
87a1def FXL-46: Dispatch analysis through a reader registry
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 2 | 43 | 373859 | 15911 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 13 | 148372 | 6336 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 11 | 104496 | 67817 | 0.0573 |
| scribe | deepseek-flash | deepseek | 1 | 48 | 48842 | 25194 | 0.0314 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 8 | 33897 | 3972 | 0.0000 |

Claude on the review(s): **$2.6771**.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/analyse.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 18; lint True; pass_to_pass True
- Mutation (stryker): killed 115, survived 4, timeout 3, no tests 0, unrun 0, static (not measured) 10; incomplete: False; error: None
- Survivors (up to 12):
- src/analyse.js:9 `return reader?.reread ? reader.reread(result, options) : result;` -> `reader.reread` ACs ['AC7']
- src/readers/fix.js:76 `while (from < startLimit) {` -> `from <= startLimit` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- src/readers/fix.js:79 `headerEnd.lastIndex = start + marker.length;` -> `start - marker.length` ACs ['AC1', 'AC2', 'AC3', 'AC5', 'AC6', 'AC7', 'AC8']
- src/readers/index.js:6 `if (id !== undefined) {` -> `true` ACs ['AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- Host copies the review read: commit `30a89a60d50c`, design sha256 `0d9f20caec72`

## Reviews that led to a fix pass
### review 1 (cost $1.5835, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': []})
- F1 [high, conf 80] src/readers/fix.js:71 `detect` applies the 4,096-character window to the whole `8=FIX…<delim>9=` signature instead of to where the FIX message starts: it slices the text first and then requires the complete header match, s
- F1: proven=True (AssertionError: assertion failed) test `test/fix-detect-window.test.js > fixReader.detect window > scores 1 for a message starting inside the first 4,096 characters whose header crosses the boundary`


## Findings and proofs (final review)
Findings:
- F1 [medium, conf 75] src/readers/fix.js:80 `detect` is not limited to the first 4,096 characters. Only the start of `8=FIX` is limited, through `prefix`. `headerEnd.exec(text)` then searches the whole te

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
pass 1 (review)

## Hidden acceptance suite
Hidden acceptance suite on trusted main `820386eaa1`: **606/625** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-core-facts.test.js | 13 | 13 |  |
| acc-decode.test.js | 5 | 5 |  |
| acc-delimited.test.js | 0 | 19 |  |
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
| acc-repeats.test.js | 16 | 16 |  |
| acc-resend.test.js | 13 | 13 |  |
| acc-restart.test.js | 6 | 6 |  |
| acc-sequence.test.js | 15 | 15 |  |
| acc-sessions-page.test.js | 16 | 16 |  |
| acc-sessions.test.js | 16 | 16 |  |
| acc-single-byte.test.js | 9 | 9 |  |
| acc-structure.test.js | 11 | 11 |  |
| acc-summary.test.js | 18 | 18 |  |
| acc-timeline.test.js | 13 | 13 |  |
| acc-trades.test.js | 14 | 14 |  |
| acc-values.test.js | 15 | 15 |  |

Hidden files expected to pass in full once FXL-46 has landed:
- `acc-readers.test.js`: 12 of 12 pass, met

Host copies from commit `30a89a60d50c`: 45 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-delimited.test.js > a header alone gives no rows, and the page shows the reader's own text` (fail)
- `test/acc-delimited.test.js > a malformed row is shown in its place among the cards` (fail)
- `test/acc-delimited.test.js > a record: number, label, head and one field per column` (fail)
- `test/acc-delimited.test.js > a row is about an order when it has a known kind or an identifier` (fail)
- `test/acc-delimited.test.js > analyse chooses the reader by the text, and by name whatever the text` (fail)
- `test/acc-delimited.test.js > columns are found by header whatever its case, spaces, _ and -; the first of two wins; others are only fields` (fail)
- `test/acc-delimited.test.js > detect: 0.9 when the header has symbol, side and an order identifier, otherwise 0` (fail)
- `test/acc-delimited.test.js > filters are offered only for the columns the file has` (fail)
- `test/acc-delimited.test.js > kind, report and side are read from the words, whatever their case` (fail)
- `test/acc-delimited.test.js > limits: 10,000 rows are read and 10,001 are refused, with a warning that names both numbers` (fail)
- `test/acc-delimited.test.js > lines: CRLF, a byte order mark and blank lines are not rows; a row with another number of values is an error` (fail)
- `test/acc-delimited.test.js > order facts: every fact is the string of its column, or null when the cell is empty` (fail)
- `test/acc-delimited.test.js > quotes: a quoted value keeps the delimiter, and two quotes are one` (fail)
- `test/acc-delimited.test.js > the core groups the rows into orders and sums them, as it does for FIX` (fail)
- `test/acc-delimited.test.js > the delimiter is the one that splits the header into the most columns; comma, then semicolon, then tab on a tie` (fail)
- `test/acc-delimited.test.js > the filters narrow the rows; the account filter keeps the whole order` (fail)
- `test/acc-delimited.test.js > the page: the strip, one card per row with a row per column, no tag, no sessions, no timeline rows` (fail)
- `test/acc-delimited.test.js > the reader is in the list after the FIX reader, with its name, noun and empty text` (fail)
- `test/acc-delimited.test.js > the reading: keys, what it has, its filters, and the empty lists` (fail)

Newly passing: 13. No regressions.
