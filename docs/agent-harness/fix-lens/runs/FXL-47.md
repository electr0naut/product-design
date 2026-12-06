# FXL-47: evidence

Patch: `FXL-47.patch` (`git format-patch 820386e..883d48d` of the trusted repo).
```
883d48d FXL-47: Detect headers that cross the reader window boundary
e9848df FXL-47: Read delimited order-history exports
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 2 | 47 | 389434 | 22484 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 10 | 128419 | 7405 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 4 | 31 | 276312 | 254625 | 0.2001 |
| scribe | deepseek-flash | deepseek | 1 | 51 | 73752 | 23990 | 0.0347 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 33223 | 3865 | 0.0000 |

Claude on the review(s): **$6.3658**.

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 10:55:25 |  |
| gates run 1 | 11:15:58 | 492 s (mutation 449 s) |
| gates run 2 | 11:46:51 | 494 s (mutation 450 s) |
| gates run 3 | 12:14:18 | 492 s (mutation 449 s) |
| review run 1 | 14:11:31 | 374 s |
| gates run 4 | 14:19:56 | 275 s (mutation 230 s) |
| review run 2 | 14:26:37 | 395 s |
| approval | 14:26:37 |  |
| scribe done | 14:32:32 |  |

Before the first gates run (triage, plan, implementation): 741 s. Whole ticket: 13026 s.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/readers.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 29; lint True; pass_to_pass True
- Mutation (stryker): killed 224, survived 21, timeout 8, no tests 0, unrun 0, static (not measured) 163; incomplete: False; error: None
- Survivors (up to 12):
- src/readers/delimited.js:52 `while (quote !== -1 && line[quote + 1] === '"') quote = line.indexOf('` -> `true` ACs ['AC9']
- src/readers/delimited.js:52 `while (quote !== -1 && line[quote + 1] === '"') quote = line.indexOf('` -> `+1` ACs ['AC9']
- src/readers/delimited.js:53 `return quote === -1 ? line.length : quote;` -> `false` ACs ['AC9']
- src/readers/delimited.js:53 `return quote === -1 ? line.length : quote;` -> `+1` ACs ['AC9']
- src/readers/delimited.js:69 `cells.push(value + line.slice(suffix, end === -1 ? line.length : end))` -> `false` ACs ['AC9']
- src/readers/delimited.js:69 `cells.push(value + line.slice(suffix, end === -1 ? line.length : end))` -> `+1` ACs ['AC9']
- src/readers/delimited.js:72 `} while (start <= line.length);` -> `start < line.length` ACs ['AC9']
- src/readers/delimited.js:45 `for (const [line] of text.replace(/^\uFEFF/, '').matchAll(/[^\r\n]+/g)` -> `/\uFEFF/` ACs ['AC1', 'AC10', 'AC11', 'AC12', 'AC13', 'AC14', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/readers/delimited.js:57 `if (!line.includes('"')) return line.split(delimiter);` -> `false` ACs ['AC1', 'AC10', 'AC11', 'AC12', 'AC13', 'AC14', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/readers/delimited.js:57 `if (!line.includes('"')) return line.split(delimiter);` -> `""` ACs ['AC1', 'AC10', 'AC11', 'AC12', 'AC13', 'AC14', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/readers/delimited.js:84 `cellStart = false;` -> `true` ACs ['AC9']
- src/readers/delimited.js:79 `for (let index = 0; index < line.length; index++) {` -> `index <= line.length` ACs ['AC1', 'AC10', 'AC11', 'AC12', 'AC13', 'AC14', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- Host copies the review read: commit `f7cbb58eae96`, design sha256 `142af67c592a`

## Reviews that led to a fix pass
### review 1 (cost $3.7121, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': ['F2']})
- F1 [high, conf 85] src/readers/delimited.js:109 `detect` slices the text to its first 4,096 characters before it parses the header line, so a header whose first character is inside the first 4,096 characters but which extends past that offset is tr
- F2 [medium, conf 65] src/readers/delimited.js:134 `link` is set from `keys[index]`, which matches every column whose header maps to an identifier. A second column for the same identifier therefore becomes an order button. The design says the first co
- F1: proven=True (AssertionError: assertion failed) test `test/delimited-window.test.js > test_delimited_detect_header_crossing_window_boundary_scores_point_nine`


## Findings and proofs (final review)
Findings:
- F1 [medium, conf 72] src/readers/delimited.js:112 `detect` can read past the first 4,096 characters. It cuts the text at the first line end at or after index 4095, not at 4,096 characters, so a header that cros
- F2 [medium, conf 50] src/readers/delimited.js:138 A later duplicate identifier column is still marked `link: true`, because the check uses every column's key rather than the column that supplies the fact. The d
- F3 [medium, conf 55] src/readers/delimited.js:86 The delimiter is not chosen by how many values each candidate splits the header into. `delimiterFor` treats a quote after any of the three candidates as opening

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1', 'F2', 'F3']}

## Fix pass
pass 1 (review)

## Hidden acceptance suite
Hidden acceptance suite on trusted main `883d48d44f`: **624/625** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-core-facts.test.js | 13 | 13 |  |
| acc-decode.test.js | 5 | 5 |  |
| acc-delimited.test.js | 18 | 19 |  |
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

Hidden files expected to pass in full once FXL-47 has landed:
- `acc-delimited.test.js`: 18 of 19 pass, **NOT MET**
  - `test/acc-delimited.test.js > detect: 0.9 when the header has symbol, side and an order identifier, otherwise 0` (fail)
- `acc-readers.test.js`: 12 of 12 pass, met

Host copies from commit `f7cbb58eae96`: 45 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-delimited.test.js > detect: 0.9 when the header has symbol, side and an order identifier, otherwise 0` (fail)

Newly passing: 19. No regressions.

**The queue holds** (expected hidden tests not passing: acc-delimited.test.js 18 of 19). Nothing after FXL-47 starts until a `release` decision for FXL-47 (or for a `hold before` card).
