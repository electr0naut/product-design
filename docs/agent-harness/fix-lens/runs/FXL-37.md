# FXL-37: evidence

Patch: `FXL-37.patch` (`git format-patch 606b658..cb0e293` of the trusted repo).
```
cb0e293 FXL-37 Render repeating groups on message cards
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 20 | 168122 | 7021 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 15 | 136568 | 6855 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 14 | 119279 | 28148 | 0.0371 |
| scribe | deepseek-flash | deepseek | 1 | 34 | 38493 | 15879 | 0.0205 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 7 | 34022 | 5615 | 0.0000 |

Claude on the review(s): **$1.5942**.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/render.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 9; lint True; pass_to_pass True
- Mutation (stryker): killed 21, survived 0, timeout 0, no tests 0, unrun 0, static (not measured) 5; incomplete: False; error: None
- Survivors (up to 12):
none
- Host copies the review read: commit `34cee8567441`, design sha256 `5a8b2a0fa2af`

## Reviews that led to a fix pass (none)

## Findings and proofs (final review)
Findings:
- F1 [medium, conf 85] src/render.js:258 The tag cell's text is built with document.createTextNode and appended. The ticket and design 8.2 require nodes to be built with document.createElement and text
- F2 [medium, conf 65] src/render.js:254 The depth and entry-start classes are set through row.classList.toggle, not through className with fixed strings. Design 8.2 limits what render.js sets on eleme

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1', 'F2']}

## Fix pass
no fix pass

## Hidden acceptance suite
Hidden acceptance suite on trusted main `cb0e293c70`: **476/476** pass.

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
| acc-restart.test.js | 11 | 11 |  |
| acc-single-byte.test.js | 9 | 9 |  |
| acc-structure.test.js | 11 | 11 |  |
| acc-summary.test.js | 18 | 18 |  |
| acc-timeline.test.js | 14 | 14 |  |
| acc-trades.test.js | 14 | 14 |  |
| acc-values.test.js | 15 | 15 |  |

Hidden files expected to pass in full once FXL-37 has landed:
- `acc-groups-page.test.js`: 10 of 10 pass, met

Host copies from commit `34cee8567441`: 35 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-check.test.js > bad tags`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-timeline.test.js > event keys`

Failing hidden tests, by name:
- none

Newly passing: 6. No regressions.
