# FXL-76: evidence

Patch: `FXL-76.patch` (`git format-patch 75b6100..cdfcefa` of the trusted repo).
```
cdfcefa FXL-76: make catalog checks compatible with mutation testing
613b0d2 FXL-76: Add English and Spanish localization catalogs
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 2 | 51 | 424370 | 17344 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 14 | 202737 | 6024 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 4 | 19166 | 19841 | 0.0151 |
| scribe | deepseek-flash | deepseek | 1 | 24 | 76334 | 16799 | 0.0266 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 5 | 65530 | 2608 | 0.0000 |

Claude on the review(s): **$1.5021**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-07 17:00 +0100: 1 calls, $1.50 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 1 calls, $1.50

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 11:25:46 |  |
| gates run 1 | 11:40:12 | 84 s |
| gates run 2 | 11:48:10 | 92 s (mutation 10 s) |
| review run 1 | 11:50:18 | 122 s |
| approval | 11:50:18 |  |
| scribe done | 11:55:08 |  |

Before the first gates run (triage, plan, implementation): 782 s. Whole ticket: 1761 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/static-checks.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 9; lint True; pass_to_pass True
- Mutation (stryker): killed 66, survived 499, timeout 0, no tests 0, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/i18n/en.js:4 `'page.notStarted': 'FIX Lens did not start. Open it through a web serv` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/i18n/en.js:3 `'page.language': 'Language',` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/i18n/en.js:5 `'page.openFile': 'Open a log file',` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/i18n/en.js:2 `'page.tagline': 'Runs entirely in this page. Nothing you paste is sent` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/i18n/en.js:6 `'page.dropHint': 'or drop a file anywhere on this page',` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/i18n/en.js:7 `'page.closeFile': 'Close file',` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/i18n/en.js:8 `'page.cancel': 'Cancel',` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/i18n/en.js:10 `'page.pasteLabel': 'Paste FIX log',` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/i18n/en.js:9 `'page.readOthers': 'Read the other files',` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/i18n/en.js:11 `'page.decode': 'Decode',` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/i18n/en.js:12 `'page.search': 'Search',` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- src/i18n/en.js:13 `'page.searchPlaceholder': 'text, tag=value or #number',` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4']
- Host copies the review read: commit `5022389f3540`, design sha256 `f0927fc46780`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
none

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': []}

## Fix pass
pass 1 (gates)

## Hidden acceptance suite
Hidden acceptance suite on trusted main `cdfcefa4fd`: **1004/1096** pass.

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
| acc-filespage.test.js | 10 | 10 |  |
| acc-filework.test.js | 21 | 21 |  |
| acc-filters.test.js | 8 | 8 |  |
| acc-findings-page.test.js | 21 | 21 |  |
| acc-findings.test.js | 38 | 39 |  |
| acc-framing-rules.test.js | 10 | 10 |  |
| acc-framing.test.js | 8 | 8 |  |
| acc-group-findings.test.js | 13 | 13 |  |
| acc-groups-page.test.js | 10 | 10 |  |
| acc-groups.test.js | 24 | 24 |  |
| acc-gzip.test.js | 11 | 11 |  |
| acc-headless.test.js | 10 | 10 |  |
| acc-heartbeats.test.js | 39 | 39 |  |
| acc-i18n-logic.test.js | 0 | 25 |  |
| acc-i18n-page.test.js | 3 | 30 |  |
| acc-i18n-present.test.js | 0 | 25 |  |
| acc-i18n.test.js | 23 | 24 |  |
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
| acc-rejects.test.js | 13 | 13 |  |
| acc-release.test.js | 0 | 13 | module did not import (feature not built yet?) |
| acc-repeats.test.js | 16 | 16 |  |
| acc-resend-early.test.js | 3 | 3 |  |
| acc-resend.test.js | 13 | 13 |  |
| acc-restart.test.js | 6 | 6 |  |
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
| acc-worker.test.js | 3 | 3 |  |

Host copies from commit `5022389f3540`: 77 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filepage.test.js > more than one file: the page says it reads one at a time, and reads nothing`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-source-checks.test.js > the four modules pass the same checks`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-findings.test.js > validate over 10,000 messages finishes in under half a second (TR-005)` (fail)
- `test/acc-i18n-logic.test.js > decoding and the findings of a message > a finding of each kind of a field: missing, empty, wrong form, not in the code set, twice` (fail)
- `test/acc-i18n-logic.test.js > decoding and the findings of a message > the findings of repeating groups: the count for one and for more, the first field, outside, not defined, missing in an entry` (fail)
- `test/acc-i18n-logic.test.js > decoding and the findings of a message > the label of a message, an unknown value, an unknown tag and a version that is not supported` (fail)
- `test/acc-i18n-logic.test.js > framing and limits > a file read in pieces that is too large is refused in the language set` (fail)
- `test/acc-i18n-logic.test.js > framing and limits > a log that is too large is refused in the language set, with its two numbers` (fail)
- `test/acc-i18n-logic.test.js > framing and limits > the text of a malformed message names the problem and the position in the language set` (fail)
- `test/acc-i18n-logic.test.js > orders > CumQty and AvgPx against the fills, with the fills named, none, and more than ten` (fail)
- `test/acc-i18n-logic.test.js > orders > LeavesQty and OrdStatus against the quantities, and a FOK order filled in part` (fail)
- `test/acc-i18n-logic.test.js > orders > an execution report without an ExecType, or with one that has no event of its own` (fail)
- `test/acc-i18n-logic.test.js > orders > how an IOC or FOK order ended` (fail)
- `test/acc-i18n-logic.test.js > orders > the notes of what is not checked, and the fills counted from a report` (fail)
- `test/acc-i18n-logic.test.js > sessions > a pair read by its Logons says so: different SubIDs, and the same ones` (fail)
- `test/acc-i18n-logic.test.js > sessions > a pair that breaks once when read as one session says it for one` (fail)
- `test/acc-i18n-logic.test.js > sessions > a pair without a Logon counts its breaks, once and several times, and says what follows` (fail)
- `test/acc-i18n-logic.test.js > sessions > the rule the reader chose is said in the language set` (fail)
- `test/acc-i18n-logic.test.js > sessions > why late heartbeats are not checked: no Logon, no interval, one and two unreadable times` (fail)
- `test/acc-i18n-logic.test.js > the readers > a delimited text with too many rows is refused in the language set` (fail)
- `test/acc-i18n-logic.test.js > the readers > the FIX reader: its name, its nouns, its empty text and the label of its Account filter` (fail)
- `test/acc-i18n-logic.test.js > the readers > the delimited reader: its name, its nouns, its empty text, a row with the wrong number of values, its filters and the label of a row` (fail)
- `test/acc-i18n-logic.test.js > the timeline > rejects: the message rejected, the tag with and without its name, the message type, the reason and the text` (fail)
- `test/acc-i18n-logic.test.js > the timeline > resend requests and their answers, a gap fill that does not move, a number too low` (fail)
- `test/acc-i18n-logic.test.js > the timeline > restarts: back to 1 with the flag, continued, gone elsewhere, the daily reset, and no Logout before` (fail)
- `test/acc-i18n-logic.test.js > the timeline > test requests answered, not answered and without an id, and late heartbeats` (fail)
- `test/acc-i18n-logic.test.js > what is not a text, and when the language is read > the language is read when a log is analysed, not when the module is loaded` (fail)
- `test/acc-i18n-logic.test.js > what is not a text, and when the language is read > the names of the events, of the fields and of their values are the same in both languages` (fail)
- `test/acc-i18n-page.test.js > a file > a change of language ends the worker and opens the same files again in the new language` (fail)
- `test/acc-i18n-page.test.js > a file > a change to the language the page already has leaves the worker and the file alone` (fail)
- `test/acc-i18n-page.test.js > a file > a file read by the real file work on the Spanish page is shown in Spanish, and a file it refuses is refused in Spanish` (fail)
- `test/acc-i18n-page.test.js > a file > a file that is shown is read again at a change of language and shown in the new one` (fail)
- `test/acc-i18n-page.test.js > a file > after a file is closed, a change of language opens nothing` (fail)
- `test/acc-i18n-page.test.js > a file > on the Spanish page the open message names Spanish` (fail)
- `test/acc-i18n-page.test.js > a file > the label of the file, of a set of files and of what was read, and the list of the files, in Spanish` (fail)
- `test/acc-i18n-page.test.js > a file > the progress line is in Spanish, whatever step the worker names in its own words` (fail)
- `test/acc-i18n-page.test.js > a file > the step of a search in a file is in Spanish too` (fail)
- `test/acc-i18n-page.test.js > a pasted log > a change of language before anything is decoded draws nothing` (fail)
- `test/acc-i18n-page.test.js > a pasted log > a change to English shows the same log in English, with the view as new and the textarea as it was` (fail)
- `test/acc-i18n-page.test.js > a pasted log > a change to the language the page already has does nothing: the view and what is drawn stay` (fail)
- `test/acc-i18n-page.test.js > a pasted log > an empty paste and a text that is too large say so in Spanish` (fail)
- `test/acc-i18n-page.test.js > a pasted log > decoded on the Spanish page, the results are in Spanish` (fail)
- `test/acc-i18n-page.test.js > index.html > every element with a text names its key, and the English of the catalogue is the text of the page` (fail)
- `test/acc-i18n-page.test.js > index.html > every placeholder and every aria-label names its key, with the English of the catalogue in the page` (fail)
- `test/acc-i18n-page.test.js > index.html > footer#about comes after main and has three paragraphs` (fail)
- `test/acc-i18n-page.test.js > index.html > nav#language is in the masthead and has the two links, English first` (fail)
- `test/acc-i18n-page.test.js > nothing is stored, and the sources pass the audit > main.js takes the language through the runtime of the catalogue` (fail)
- `test/acc-i18n-page.test.js > nothing is stored, and the sources pass the audit > the language is kept nowhere: no storage, no cookie, and the address is only read` (fail)
- `test/acc-i18n-page.test.js > nothing is stored, and the sources pass the audit > the page of FXL-79 has the language links and every source passes the audit, the catalogue too` (fail)
- `test/acc-i18n-page.test.js > the language of the page > #lang=en gives the English page in a Spanish browser` (fail)
- `test/acc-i18n-page.test.js > the language of the page > a change of the hash changes the page: there and back, and to the browser's language when the hash goes` (fail)
- `test/acc-i18n-page.test.js > the language of the page > the theme button names the other theme in the language of the page, and keeps it at a change of language` (fail)
- `test/acc-i18n-page.test.js > the language of the page > with #lang=es the page is in Spanish: texts, placeholders, labels, headings, the theme button and the link of the language` (fail)
- `test/acc-i18n-page.test.js > the language of the page > without a hash a Spanish browser gives the Spanish page` (fail)
- `test/acc-i18n-page.test.js > the language of the page > without a hash an English browser gives the English page, as do a browser of another language and a hash that is not exact` (fail)
- `test/acc-i18n-present.test.js > the file work > a file opened in Spanish is presented in Spanish, with the error of a message at its line and column` (fail)
- `test/acc-i18n-present.test.js > the file work > a file that cannot be read is refused in the language of the open message` (fail)
- `test/acc-i18n-present.test.js > the file work > a file without a FIX message says so in the language of the open message` (fail)
- `test/acc-i18n-present.test.js > the file work > a message before any file is ready, and one of an unknown type, fail in the language of the last open message` (fail)
- `test/acc-i18n-present.test.js > the file work > an order of the files that is no order is refused in the language of the open message` (fail)
- `test/acc-i18n-present.test.js > the file work > several files: the name of the set, the File filter, the place of a card and an error with its file` (fail)
- `test/acc-i18n-present.test.js > the file work > the file work sets the language of its own module graph and the test's language is English afterwards` (fail)
- `test/acc-i18n-present.test.js > the file work > the names of the steps are the same in every language` (fail)
- `test/acc-i18n-present.test.js > the file work > the same work answers in English again when the next open message names no language` (fail)
- `test/acc-i18n-present.test.js > the lines of the pages > messages, orders, sessions and symbols, all of them and those shown` (fail)
- `test/acc-i18n-present.test.js > the lines of the pages > pageLabel: the general sentence takes the reader's noun, and the page's own lists have their sentences` (fail)
- `test/acc-i18n-present.test.js > what present gives > no row of a delimited text matches: the noun is the reader's` (fail)
- `test/acc-i18n-present.test.js > what present gives > nothing to show: no trades, no events, and no message that matches the filters` (fail)
- `test/acc-i18n-present.test.js > what present gives > the banner of an order: its state with the fills, how it ended, the reason of a reject, and where its fills are counted from` (fail)
- `test/acc-i18n-present.test.js > what present gives > the cards: the title of a malformed message, its error, a repeat, the notes and the sequence number` (fail)
- `test/acc-i18n-present.test.js > what present gives > the labels of the filters are the reader's, and a log that is too large is refused in the language set` (fail)
- `test/acc-i18n-present.test.js > what present gives > the same execution in other messages: in one, and in several with the session it went to` (fail)
- `test/acc-i18n-present.test.js > what present gives > the sessions: the notes, the rule of a pair and the button that changes it` (fail)
- `test/acc-i18n-present.test.js > what present gives > the strip of a delimited text counts rows` (fail)
- `test/acc-i18n-present.test.js > what present gives > the strip of figures: the reader, the messages, valid, malformed, gaps, orders and findings` (fail)
- `test/acc-i18n-present.test.js > what present gives > the timeline: the sequence number, an answer, a repeat, and the texts of the events` (fail)
- `test/acc-i18n-present.test.js > what present gives > the trading summary: its note, what was left out and what was not matched, for one and for more` (fail)
- `test/acc-i18n-present.test.js > what render and draw put on the page > draw: what present gave in Spanish is drawn in Spanish, with the texts of the drawing in the language set then` (fail)
- `test/acc-i18n-present.test.js > what render and draw put on the page > render: an order that is picked has its banner and the button back to all messages; a session that ended cleanly says so` (fail)
- `test/acc-i18n-present.test.js > what render and draw put on the page > render: the heads of the tables, the buttons of the pagers and the controls of the filters` (fail)
- `test/acc-i18n.test.js > the runtime > tn: a count among the values is the one that is written` (fail)
- `test/acc-release.test.js > <collection>` (error)
- `test/acc-release.test.js > the release folder (AC-164) > 404.html is a page of its own with no script, style or link` (skip)
- `test/acc-release.test.js > the release folder (AC-164) > SHA256SUMS names every other file once, sorted, with its hash` (skip)
- `test/acc-release.test.js > the release folder (AC-164) > a second run from the same files gives the same bytes` (skip)
- `test/acc-release.test.js > the release folder (AC-164) > copies the stylesheet and every file under src byte for byte` (skip)
- `test/acc-release.test.js > the release folder (AC-164) > holds the page, its modules, the headers and the list of hashes, and nothing else` (skip)
- `test/acc-release.test.js > the release folder (AC-164) > index.html differs from the page only by the two integrity values, and they are right` (skip)
- `test/acc-release.test.js > the release folder (AC-164) > refuses a folder that exists and leaves it as it was` (skip)
- `test/acc-release.test.js > the release folder (AC-164) > refuses to run without a folder` (skip)
- `test/acc-release.test.js > the response headers (AC-165) > no header line is longer than Cloudflare Pages reads` (skip)
- `test/acc-release.test.js > the response headers (AC-165) > the other headers are set once each` (skip)
- `test/acc-release.test.js > the response headers (AC-165) > the permissions policy denies every feature it names, the sensitive ones among them` (skip)
- `test/acc-release.test.js > the response headers (AC-165) > the policy allows only the page's own files and no connection` (skip)

Failed in the first run and passed when the suite ran again (counted as passing): `test/acc-pager.test.js > main.js: the page buttons move through the pages and bring the results back into view`

Newly passing: 26. **REGRESSIONS (passed before, not now): `test/acc-findings.test.js > validate over 10,000 messages finishes in under half a second (TR-005)`**

**The queue holds** (hidden regression). Nothing after FXL-76 starts until a `release` decision for FXL-76 (or for a `hold before` card).
