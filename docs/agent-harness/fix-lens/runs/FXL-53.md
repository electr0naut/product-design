# FXL-53: evidence

Patch: `FXL-53.patch` (`git format-patch 91ae22c..137f367` of the trusted repo).
```
137f367 FXL-53: Add exact decimal arithmetic
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 1 | 22 | 172291 | 7020 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 15 | 127065 | 6333 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 1 | 4 | 8838 | 55894 | 0.0353 |
| scribe | deepseek-flash | deepseek | 1 | 49 | 69002 | 28508 | 0.0371 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 6 | 30635 | 3291 | 0.0000 |

Claude on the review(s): **$0.9051**.
Claude's usage windows these calls counted against:
- `five_hour`, resets 2026-12-01 00:40 +0100: 1 calls, $0.91 so far; last answer `allowed` (isUsingOverage False, overageDisabledReason org_level_disabled, overageStatus rejected); of that, this ticket: 1 calls, $0.91

## Times
| step | ended (UTC) | took |
|---|---|---|
| the ticket could start | 22:57:04 |  |
| gates run 1 | 23:06:35 | 20 s (mutation 3 s) |
| review run 1 | 23:11:19 | 278 s |
| approval | 23:11:19 |  |
| scribe done | 23:16:23 |  |

Before the first gates run (triage, plan, implementation): 552 s. Whole ticket: 1158 s.

## Tier, gates, mutation
- Tier: **standard** (no high- or low-risk signal); refuter skipped: False
- Gates: passed **True**; valid tests 15; lint True; pass_to_pass True
- Mutation (stryker): killed 113, survived 16, timeout 0, no tests 2, unrun 0, static (not measured) 0; incomplete: False; error: None
- Survivors (up to 12):
- src/decimal.js:5 `const powerOfTen = scale => 10n ** BigInt(scale);` -> `() => undefined` ACs ['AC0']
- src/decimal.js:7 `const unitsAtScale = (decimal, scale) => decimal.units * powerOfTen(sc` -> `() => undefined` ACs ['AC0']
- src/decimal.js:6 `const abs = units => units < 0n ? -units : units;` -> `units <= 0n` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5']
- src/decimal.js:9 `export const ZERO = Object.freeze({ units: 0n, scale: 0 });` -> `{}` ACs ['AC0']
- src/decimal.js:18 `const scale = Math.max(a.scale, b.scale);` -> `Math.min(a.scale, b.scale)` ACs ['AC2']
- src/decimal.js:37 `if (units === 0n) return '0';` -> `false` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4']
- src/decimal.js:38 `if (scale === 0) return units.toString();` -> `false` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4']
- src/decimal.js:42 `while (end > point && digits[end - 1] === '0') end -= 1;` -> `true` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4']
- src/decimal.js:42 `while (end > point && digits[end - 1] === '0') end -= 1;` -> `end >= point` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4']
- src/decimal.js:45 `return (units < 0n ? '-' : '') + whole + (fraction ? `.${fraction}` : ` -> `units <= 0n` ACs ['AC0', 'AC1', 'AC2', 'AC3', 'AC4']
- src/decimal.js:55 `if ((numerator < 0n) !== (denominator < 0n)) units = -units;` -> `numerator <= 0n` ACs ['AC3', 'AC4']
- src/decimal.js:55 `if ((numerator < 0n) !== (denominator < 0n)) units = -units;` -> `denominator <= 0n` ACs ['AC3', 'AC4']
- Host copies the review read: commit `faff02018620`, design sha256 `6d807d5edc81`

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
Hidden acceptance suite on trusted main `137f3675a9`: **717/717** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-core-facts.test.js | 13 | 13 |  |
| acc-decimal.test.js | 7 | 7 |  |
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
| acc-rejects.test.js | 13 | 13 |  |
| acc-repeats.test.js | 16 | 16 |  |
| acc-resend-early.test.js | 3 | 3 |  |
| acc-resend.test.js | 13 | 13 |  |
| acc-restart.test.js | 6 | 6 |  |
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

Host copies from commit `faff02018620`: 51 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-readers.test.js > the layers: analyse reaches the readers through readers/index only`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- none

Newly passing: 7. No regressions.
