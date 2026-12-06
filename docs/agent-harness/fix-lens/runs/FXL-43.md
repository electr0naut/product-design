# FXL-43: evidence

Patch: `FXL-43.patch` (`git format-patch 39255c4..b1b4366` of the trusted repo).
```
b1b4366 FXL-43: Exclude session-only messages from order facts
3f33aee FXL-43: Expose FIX reader metadata and decoded facts
```

## Models and cost (sessions started while this ticket ran)
| profile | model | provider | sessions | api calls | input tok | output tok | cost USD |
|---|---|---|---|---|---|---|---|
| implementer | gpt-6.2-sol | openai-codex | 2 | 32 | 288502 | 14410 | 0.0000 |
| planner | gpt-6.2-sol | openai-codex | 1 | 16 | 157123 | 6851 | 0.0000 |
| reviewer | deepseek-flash | deepseek | 2 | 22 | 197457 | 75235 | 0.0786 |
| scribe | deepseek-flash | deepseek | 1 | 38 | 53171 | 27630 | 0.0322 |
| triage | qwen3.7-plus | alibaba-token-plan | 1 | 9 | 72466 | 11781 | 0.0000 |

Claude on the review(s): **$2.4291**.

## Tier, gates, mutation
- Tier: **high** (the diff edits or deletes the existing test test/analyse.test.js); refuter skipped: False
- Gates: passed **True**; valid tests 18; lint True; pass_to_pass True
- Mutation (stryker): killed 156, survived 2, timeout 0, no tests 0, unrun 0, static (not measured) 55; incomplete: False; error: None
- Survivors (up to 12):
- src/facts.js:38 `return identifier && field.link !== true ? { ...field, link: true } : ` -> `true` ACs ['AC10', 'AC11', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- src/facts.js:38 `return identifier && field.link !== true ? { ...field, link: true } : ` -> `false` ACs ['AC10', 'AC11', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9']
- Host copies the review read: commit `c4acccb64d23`, design sha256 `0d9f20caec72`

## Reviews that led to a fix pass
### review 1 (cost $1.3781, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': []})
- F1 [high, conf 82] src/facts.js:43 The guard that returns `order: null` only checks whether tags 11, 37 or 41 are absent. It does not exclude Logon (35=A), Heartbeat (35=0) or Reject (35=3), so any of those carrying an order identifier
- F1: proven=True (AssertionError: assertion failed) test `test/facts-session-order.test.js > test_facts_session_messages_with_order_identifiers_have_no_order`


## Findings and proofs (final review)
Findings:
- F1 [medium, conf 85] src/facts.js:44 `facts` adds an exception the ticket doesn't have. MsgType A, 0 and 3 always get `order: null`, even when the message has field 11, 37 or 41. The ticket's rule 

Proofs:
none

Decision: {'blocking': [], 'blocking_unproven': [], 'notes': ['F1']}

## Fix pass
pass 1 (review)

## Hidden acceptance suite
Hidden acceptance suite on trusted main `b1b4366149`: **563/606** pass.

| file | passed | total | note |
|---|---|---|---|
| acc-analyse.test.js | 3 | 3 |  |
| acc-check.test.js | 9 | 9 |  |
| acc-core-facts.test.js | 1 | 13 |  |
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
| acc-reader-page.test.js | 1 | 20 |  |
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

Hidden files expected to pass in full once FXL-43 has landed:
- `acc-facts.test.js`: 18 of 18 pass, met
- `acc-filters.test.js`: 8 of 8 pass, met
- `acc-sessions.test.js`: 16 of 16 pass, met

Host copies from commit `c4acccb64d23`: 44 hidden test files.

Retired on purpose (not counted): `test/acc-analyse.test.js > over a limit nothing is decoded`, `test/acc-analyse.test.js > result keys`, `test/acc-check.test.js > bad tags`, `test/acc-events.test.js > event keys include origClOrdId and execRefId`, `test/acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each decoded message by analyse()`, `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`, `test/acc-framing.test.js > text with no 8=FIX gives an empty list`, `test/acc-group-findings.test.js > analyse() adds groups to each decoded message: the rows of readGroups, one per field`, `test/acc-limits.test.js > byte limit is UTF-8 and inclusive at 1,048,576`, `test/acc-limits.test.js > message limit: 1,000 accepted, 1,001 refused, warning names both numbers`, `test/acc-pager.test.js > the two pagers: last in #summary after the filters, last in #decode after the cards`, `test/acc-pager.test.js > with an order selected the pages run over its messages, and the banner is the same on every page`, `test/acc-presentation.test.js > empty states and the size warning`, `test/acc-render.test.js > a second render replaces the first, and errors and the size warning are shown`, `test/acc-render.test.js > an unsupported version is labelled and its fields are shown raw, without made-up names`, `test/acc-render.test.js > decode rows show tag, name, raw value and enum meaning`, `test/acc-render.test.js > pasted markup is shown as text and creates no element`, `test/acc-render.test.js > timeline rows show every AC-010 field for an order event`, `test/acc-restart.test.js > ResetSeqNumFlag still restarts, with or without the number 1`, `test/acc-restart.test.js > a gap after a Logon numbered 1 without ResetSeqNumFlag is found`, `test/acc-restart.test.js > a second restart is followed too`, `test/acc-restart.test.js > the same on FIX 4.2`, `test/acc-restart.test.js > when the other side answers with its own Logon numbered 1, both directions restart`, `test/acc-timeline.test.js > PossDup does not gap or advance`, `test/acc-timeline.test.js > event keys`, `test/acc-trades.test.js > the summary holds the strip, then the trades, then the filters`

Failing hidden tests, by name:
- `test/acc-core-facts.test.js > a FIX log gives the same groups, summary and left-out count when every record's fields are taken away` (fail)
- `test/acc-core-facts.test.js > leftOutFills: a fill or correction whose quantity or price is not a number is left out and counted` (fail)
- `test/acc-core-facts.test.js > orderGroups: a ClOrdID belongs to its client and an OrderID to its executor` (fail)
- `test/acc-core-facts.test.js > orderGroups: a record without order facts, or with no identifier, is in no group` (fail)
- `test/acc-core-facts.test.js > orderGroups: fields are not read, whatever they say` (fail)
- `test/acc-core-facts.test.js > orderGroups: records are grouped by the identifiers in their order facts` (fail)
- `test/acc-core-facts.test.js > tradeSummary and leftOutFills: fields are not read, whatever they say` (fail)
- `test/acc-core-facts.test.js > tradeSummary: a fill without a symbol, a side or a quantity above zero adds nothing` (fail)
- `test/acc-core-facts.test.js > tradeSummary: a trade cancel takes its fill out and a trade correct replaces its figures, wherever they stand` (fail)
- `test/acc-core-facts.test.js > tradeSummary: only the records shown are summed` (fail)
- `test/acc-core-facts.test.js > tradeSummary: orders and fills are summed from the order facts` (fail)
- `test/acc-core-facts.test.js > tradeSummary: the same ExecID again from the same executor and order is counted once; from another executor it is another fill` (fail)
- `test/acc-reader-page.test.js > a FIX log gives the same filter options and filtered messages when every record's fields are taken away` (fail)
- `test/acc-reader-page.test.js > a FIX log: the strip starts with the reader's name and the rest is as before` (fail)
- `test/acc-reader-page.test.js > another reader: a chosen filter narrows the page and is counted with the noun` (fail)
- `test/acc-reader-page.test.js > another reader: a field is a row of the card; one without a tag has an empty tag cell` (fail)
- `test/acc-reader-page.test.js > another reader: a value is an order button when the reader marks it, never because of its tag or name` (fail)
- `test/acc-reader-page.test.js > another reader: an event's identifier is a button only when it is one of its record's order facts` (fail)
- `test/acc-reader-page.test.js > another reader: has.groups false draws no group indentation` (fail)
- `test/acc-reader-page.test.js > another reader: has.sessions false leaves the panel out even when sessions are given` (fail)
- `test/acc-reader-page.test.js > another reader: its own filters are offered, with their values` (fail)
- `test/acc-reader-page.test.js > another reader: the card head is drawn from head, and what is null is left empty` (fail)
- `test/acc-reader-page.test.js > another reader: the order story is drawn from the order facts` (fail)
- `test/acc-reader-page.test.js > another reader: the strip names it and counts with its noun; what it does not have is not drawn` (fail)
- `test/acc-reader-page.test.js > another reader: the trading summary is drawn from the order facts` (fail)
- `test/acc-reader-page.test.js > another reader: with no record at all the page shows the reader's own text` (fail)
- `test/acc-reader-page.test.js > applyFilters: a filter keeps the records with that value; the account filter keeps the whole order` (fail)
- `test/acc-reader-page.test.js > filterOptions: the filters are the keys the records carry, whatever they are called` (fail)
- `test/acc-reader-page.test.js > the layers: orders, summary, filters, paging and the page import no module that knows FIX` (fail)
- `test/acc-reader-page.test.js > the layers: orders, summary, filters, paging and the page look up no FIX field` (fail)
- `test/acc-reader-page.test.js > the page line names the records with the reader's noun` (fail)
- `test/acc-readers.test.js > <collection>` (error)

Newly passing: 22. **REGRESSIONS (passed before, not now): `test/acc-filters.test.js > FILTERS is the five filters, in order`, `test/acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as before`**

**The queue holds** (hidden regression). Nothing after FXL-43 starts until a `release` decision for FXL-43 (or for a `hold before` card).
