# FXL-36: evidence

Patch: `FXL-36.patch` (`git format-patch bd64884..606b658` of the trusted repo).
```
606b658 FXL-36 Use repeating group layout in validation and analysis
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 15 | 136394 | 6077 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 20 | 183056 | 10011 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 3 | 5687 | 61219 | 0.0378 |
| scribe | deepseek-flash | deepseek | 1 | 47 | 46081 | 24684 | 0.0300 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 30996 | 3108 | 0.0000 |

Claude on the review(s): **$0.5971**.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/analyse.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 11; lint True; pass_to_pass True
- Mutation (stryker): killed 18, survived 1, timeout 1, no tests 0, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/validate.js:139 `if (def && layout.rows[index].depth === 0 && def.allowed.has(tag) && !` -> `true` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8']
- Host copies the review read: commit `34cee8567441`, design sha256 `5a8b2a0fa2af`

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
Hidden acceptance suite on trusted main `606b658dc1`: **470/476** pass.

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
| acc-findings-page.test.js | 21 | 21 |  |
| acc-findings.test.js | 39 | 39 |  |
| acc-framing-rules.test.js | 10 | 10 |  |
| acc-framing.test.js | 8 | 8 |  |
| acc-group-findings.test.js | 14 | 14 |  |
| acc-groups-page.test.js | 4 | 10 |  |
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
| acc-restart.test.js | 11 | 11 |  |
| acc-single-byte.test.js | 9 | 9 |  |
| acc-structure.test.js | 11 | 11 |  |
| acc-summary.test.js | 18 | 18 |  |
| acc-timeline.test.js | 14 | 14 |  |
| acc-trades.test.js | 14 | 14 |  |
| acc-values.test.js | 15 | 15 |  |

Hidden files expected to pass in full once FXL-36 has landed:
- `acc-group-findings.test.js`: 14 of 14 pass, met

Host copies from commit `34cee8567441`: 35 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-check.test.js > bad tags`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-timeline.test.js > event keys`

Failing hidden tests, by name:
- `test/acc-groups-page.test.js > a row can be flagged and in a group at once` (fail)
- `test/acc-groups-page.test.js > depths above 4 use depth-4, and the classes come from a fixed list` (fail)
- `test/acc-groups-page.test.js > each row inside a group has the class of its depth, and the first row of each entry is marked` (fail)
- `test/acc-groups-page.test.js > styles.css indents the four depths and styles the entry number` (fail)
- `test/acc-groups-page.test.js > the first row of an entry shows the entry's number before the tag number, in a span of its own` (fail)
- `test/acc-groups-page.test.js > values from the log never reach a class or markup in a group row` (fail)

Newly passing: 10. No regressions.
