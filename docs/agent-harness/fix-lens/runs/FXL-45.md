# FXL-45: evidence

Patch: `FXL-45.patch` (`git format-patch 0830ea0..a8dbe3f` of the trusted repo).
```
a8dbe3f FXL-45 Render and filter using reader projections
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 22 | 220673 | 15299 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 13 | 140214 | 6757 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 6 | 64948 | 47443 | 0.0392 |
| scribe | deepseek-flash | deepseek | 1 | 48 | 47186 | 22385 | 0.0289 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 4 | 29551 | 3397 | 0.0000 |

Claude on the review(s): **$1.3010**.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/filters.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 17; lint True; pass_to_pass True
- Mutation (stryker): killed 233, survived 14, timeout 0, no tests 1, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/filters.js:37 `const active = filterKeys(decoded).filter(key => key !== 'session' && ` -> `true` ACs ['AC0', 'AC1', 'AC5']
- src/filters.js:37 `const active = filterKeys(decoded).filter(key => key !== 'session' && ` -> `key !== 'session' || key !== 'findings'` ACs ['AC0', 'AC1', 'AC5']
- src/filters.js:37 `const active = filterKeys(decoded).filter(key => key !== 'session' && ` -> `true` ACs ['AC0', 'AC1', 'AC5']
- src/filters.js:37 `const active = filterKeys(decoded).filter(key => key !== 'session' && ` -> `""` ACs ['AC0', 'AC1', 'AC5']
- src/filters.js:37 `const active = filterKeys(decoded).filter(key => key !== 'session' && ` -> `true` ACs ['AC0', 'AC1', 'AC5']
- src/filters.js:37 `const active = filterKeys(decoded).filter(key => key !== 'session' && ` -> `""` ACs ['AC0', 'AC1', 'AC5']
- src/render.js:97 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `true` ACs ['AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/render.js:97 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `key !== 'session' || key !== 'findings'` ACs ['AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/render.js:97 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `true` ACs ['AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/render.js:97 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `""` ACs ['AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/render.js:97 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `true` ACs ['AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/render.js:97 `.filter(({ key }) => key !== 'session' && key !== 'findings' && chosen` -> `""` ACs ['AC10', 'AC11', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- Host copies the review read: commit `c4acccb64d23`, design sha256 `0d9f20caec72`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 55] src/render.js:387 The empty text is chosen by `total === 0`, and `total` counts malformed entries as well as records (`decoded.length + errors.length`). A reading with no record 

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `a8dbe3f4d8`: **593/606** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-core-facts.test.js | 13 | 13 |  |
| acc-decode.test.js | 5 | 5 |  |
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
| acc-reader-page.test.js | 19 | 20 |  |
| acc-readers.test.js | 0 | 12 | module did not import (feature not built yet?) |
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

Hidden files expected to pass in full once FXL-45 has landed:
- `acc-reader-page.test.js`: 19 of 20 pass, **NOT MET**
  - `test/acc-reader-page.test.js > the layers: orders, summary, filters, paging and the page look up no FIX field` (fail)

Host copies from commit `c4acccb64d23`: 44 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-reader-page.test.js > the layers: orders, summary, filters, paging and the page look up no FIX field` (fail)
- `test/acc-readers.test.js > <collection>` (error)

Newly passing: 16. No regressions.

**The queue holds** (expected hidden tests not passing: acc-reader-page.test.js 19 of 20). Nothing after FXL-45 starts until a `release` decision for FXL-45 (or for a `hold before` card).
