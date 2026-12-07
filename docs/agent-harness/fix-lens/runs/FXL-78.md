# FXL-78: evidence

Patch: `FXL-78.patch` (`git format-patch 734228f..92edb15` of the trusted repo).
```
92edb15 FXL-78: Localize presentation, drawing, and file work
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | deepseek-flash | deepseek | 2 | 61 | 84377 | 37615 | 0.0428 |
| implementer | gpt-6.2-sol | openai-codex | 1 | 35 | 316478 | 13549 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 19 | 173195 | 7128 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 31 | 412068 | 228817 | 0.2123 |
| scribe | deepseek-flash | deepseek | 1 | 72 | 60737 | 41820 | 0.0506 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 9 | 33567 | 3405 | 0.0000 |

Claude on the review(s): **$2.6668**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-07 17:00 +0100: 4 calls, $5.90 so far; last answer `allowed` (isUsingOverage False, overageResetsAt 1798761600, overageStatus allowed); of that, this ticket: 2 calls, $2.67

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 12:58:43 |  |
| gates run 1 | 13:27:30 | 371 s (mutation 281 s) |
| review run 1 | 13:46:59 | 1163 s |
| approval | 13:46:59 |  |
| scribe done | 14:39:01 |  |

Before the first gates run (triage, plan, implementation): 1357 s. Whole ticket: 6018 s.

## Tier, gates, mutation
- Tier: **high** (the diff changes 689 lines (limit 500)); refuter skipped: False
- Gates: passed **True**; valid tests 7; lint True; pass_to_pass True
- Mutation (stryker): killed 350, survived 25, timeout 0, no tests 4, unrun 0, static (not measured) 5; incomplete: False; error: None
- Survivors (up to 12):
- src/filework.js:165 `if (!before || !after || !error.text.startsWith(before) || !error.text` -> `false` ACs ['AC4']
- src/filework.js:165 `if (!before || !after || !error.text.startsWith(before) || !error.text` -> `(!before || !after || !error.text.startsWith(befor` ACs ['AC4']
- src/filework.js:165 `if (!before || !after || !error.text.startsWith(before) || !error.text` -> `false` ACs ['AC4']
- src/filework.js:165 `if (!before || !after || !error.text.startsWith(before) || !error.text` -> `(!before || !after) && !error.text.startsWith(befo` ACs ['AC4']
- src/filework.js:165 `if (!before || !after || !error.text.startsWith(before) || !error.text` -> `false` ACs ['AC4']
- src/filework.js:165 `if (!before || !after || !error.text.startsWith(before) || !error.text` -> `!before && !after` ACs ['AC4']
- src/present.js:34 `stat(t('present.shownOf', { shown: shown.size + errors.length, total, ` -> `shown.size - errors.length` ACs ['AC1', 'AC2', 'AC5']
- src/present.js:232 `if (!events.length) return { empty: t('present.noEvents'), rows: [] };` -> `["Stryker was here"]` ACs ['AC1', 'AC2', 'AC4']
- src/present.js:156 `base: entry?.base != null ? t('present.fillsCountedFrom', { number: en` -> `entry.base` ACs ['AC1', 'AC2']
- src/present.js:273 `const joined = items.length === 1 ? last : t('present.listAnd', { item` -> `+1` ACs []
- src/present.js:273 `const joined = items.length === 1 ? last : t('present.listAnd', { item` -> `""` ACs []
- src/present.js:238 `const unanswered = record != null && !Object.hasOwn(record, 'answers')` -> `""` ACs ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6']
- Host copies the review read: commit `e7681323d6f2`, design sha256 `f0927fc46780`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 55] src/filework.js:161 The file error is not built from its parts. `checkMessage` returns only {number, position, rule, text}. The new `problemOf` recovers the problem by rendering `f

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `92edb15d97`: **1052/1095** pass.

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
| acc-findings.test.js | 39 | 39 |  |
| acc-framing-rules.test.js | 10 | 10 |  |
| acc-framing.test.js | 8 | 8 |  |
| acc-group-findings.test.js | 13 | 13 |  |
| acc-groups-page.test.js | 10 | 10 |  |
| acc-groups.test.js | 24 | 24 |  |
| acc-gzip.test.js | 11 | 11 |  |
| acc-headless.test.js | 10 | 10 |  |
| acc-heartbeats.test.js | 39 | 39 |  |
| acc-i18n-logic.test.js | 24 | 25 |  |
| acc-i18n-page.test.js | 3 | 30 |  |
| acc-i18n-present.test.js | 24 | 25 |  |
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
| acc-paging.test.js | 13 | 14 |  |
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

Host copies from commit `e7681323d6f2`: 77 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filepage.test.js > more than one file: the page says it reads one at a time, and reads nothing`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-pick.test.js > a half is still found when the whole part has eight, nine or ten digits`, `test/acc-pick.test.js > a thousand averages on a half, each checked against decimal arithmetic`, `test/acc-pick.test.js > an average exactly on a half is rounded away from zero`, `test/acc-pick.test.js > quantities and the net on a half: away from zero on both sides`, `test/acc-pick.test.js > values that are not on a half round as before`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-source-checks.test.js > the four modules pass the same checks`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > figures: four decimals at most, no trailing zeros, no thousands separator, zero net without a sign`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-i18n-logic.test.js > orders > an execution report without an ExecType, or with one that has no event of its own` (fail)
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
- `test/acc-i18n-present.test.js > the lines of the pages > pageLabel: the general sentence takes the reader's noun, and the page's own lists have their sentences` (fail)
- `test/acc-paging.test.js > the module exports PAGE_SIZE 200, pageOf and pageLabel` (fail)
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

Newly passing: 23. **REGRESSIONS (passed before, not now): `test/acc-paging.test.js > the module exports PAGE_SIZE 200, pageOf and pageLabel`**

**The queue holds** (hidden regression). Nothing after FXL-78 starts until a `release` decision for FXL-78 (or for a `hold before` card).
