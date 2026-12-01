# Idea Canvas: Recon Desk

## Date: 2026-12-01
## Author: Drafted by Claude for Ubay Gonzalez
## Status: Draft

> Second pilot product for the agent delivery harness. Ubay chose it on 2026-12-01 ("go") from a proposal to
> test kinds of development that FIX Lens did not: a backend service, a database, an API, background work and
> an integration. Every figure below is an assumption to be replaced, not evidence.

---

## 1. Problem Statement
A trading desk hears about each execution twice: once from its own order system, and once from the broker,
usually as a drop-copy file or feed. The two records should agree on order, side, symbol, quantity and price.
When they do not, someone has a position or a settlement that is wrong, and the earlier it is found the
cheaper it is to fix.

Today a middle-office or support technician compares the two by hand, with exported files and a spreadsheet.
It takes time every morning, it depends on one person's formulas, differences in rounding and identifiers
produce false alarms, and there is no record of who looked at a difference and what they decided.

The people with the problem are the technicians who do the comparison and the desk head who needs to know
that yesterday's trades are clean.

## 2. Target Market
- **Primary audience:** internal. Middle-office and FIX support technicians; the same team that uses FIX Lens.
- **Market size (TAM/SAM/SOM):** not applicable. This is an internal proof of concept, not a commercial product.
- **Customer segments:** operators who investigate and resolve differences; viewers (desk heads, risk) who
  only read the result.

## 3. Value Proposition
The comparison runs by itself as soon as both sides have arrived. The operator starts the day with a short
list of real differences, each with both records side by side and the reason they differ, instead of two
files and a spreadsheet. Every difference ends with a recorded decision and a name. Compared with the
spreadsheet, the matching rules are written down, tested and the same every day.

## 4. Proposed Solution
A small service with a web page on top:
- **Ingest:** accepts execution records from two sources, a broker drop-copy and an internal order-system
  export, as uploaded files and through an API. A repeated record is recognised and stored once. A corrected
  or cancelled execution replaces the one it refers to.
- **Store:** keeps every record and every version of it in a database.
- **Match:** a background job pairs records from the two sides by broker, order and execution identifiers,
  then compares side, symbol, quantity and price within a stated tolerance.
- **Breaks:** whatever does not pair, or pairs and disagrees, is a break with a type: missing on one side,
  quantity differs, price differs, duplicated, arrived late.
- **Resolve:** an operator assigns a break, adds a note and closes it with a reason. A viewer can read
  everything and change nothing.
- **Report:** a daily summary by broker and by break type, on the page and as a file.

Not in the first version: live FIX connections, any connection to a real order system or broker, positions,
settlement instructions, or real trade data. All data is synthetic and loaded by hand or by test.

## 5. Revenue Model
- **Pricing strategy:** not applicable; internal tool.
- **Revenue streams:** none.
- **Unit economics:** the cost is build time and one small server. The return is technician time saved each
  morning and breaks found earlier (both to be measured, see section 9).

## 6. Competitive Landscape
| Competitor | Strengths | Weaknesses | Our Differentiator |
|-----------|-----------|------------|-------------------|
| Spreadsheet and exported files | Free, flexible, already in use | Manual, one person's formulas, no record of decisions | Runs by itself; rules written down and tested; every decision recorded |
| Commercial reconciliation platforms | Mature, cover many asset classes and settlement | Expensive, long to configure, far more than this job needs | Small, built for one comparison, ready in weeks |
| Reports from the order system | Already inside a trusted system | Shows one side only; the broker's view is missing | Compares both sides |
| Broker end-of-day statements | Authoritative for the broker's side | Arrive late, one format per broker, read by eye | Same-day, one format, differences worked out for the reader |

## 7. Key Assumptions
1. Both sources can be exported as files with stable identifiers for the order and the execution.
2. Most executions pair on identifiers alone; the cases that need judgment are few enough to list by hand.
3. A price tolerance and a rounding rule can be agreed and written down once per broker.
4. Operators will record a reason for each break if it takes one click and one line.
5. Synthetic data is enough to prove the tool before anyone asks to load real trades.

## 8. Design Partners / Client Evidence
- **Design partners consulted:** none yet.
- **Client feedback:** none yet.
- **Evidence status:** None yet

## 9. Success Metrics
- **North star metric:** share of a day's executions matched with no person involved.
- **Leading indicators:** time from the second file arriving to the break list being ready; false breaks
  (closed as "not a real difference") per 1,000 executions; breaks closed with a reason on the same day.
- **Lagging indicators:** technician time spent on the morning comparison; breaks first found after
  settlement date.

## 10. High-Level Timeline
| Phase | Duration | Milestone |
|-------|----------|-----------|
| Design | 1 week | BRD, PRD and technical design approved; matching rules and break types agreed |
| Phase 1 | 1 week | Ingest both sources, store, match on identifiers, list breaks through the API |
| Phase 2 | 1 week | Corrections and cancellations, tolerances, late and duplicated records |
| Phase 3 | 1 week | Web page, operator and viewer roles, resolving breaks, daily report |
| Phase 4 | 1 week | Packaged as a container; a run on a full synthetic trading day |

Durations assume the agent delivery harness builds the tickets, at the rate seen on FIX Lens.

## 11. Initial Resource Estimate
- **Team:** one owner who approves designs and answers blocked tickets (Ubay); the agent delivery harness for
  the build; a reviewer session for designs, tickets and hidden acceptance tests.
- **Budget:** assumption, under 20 US dollars of billed model usage for the whole build, from the FIX Lens
  figures (about 4.56 dollars for 51 tickets); Claude review on the existing subscription.
- **Infrastructure:** the lab VM only. One Python service and one database, both inside the build container
  with no network. No hosted services.

## 12. Open Questions
- Which database: SQLite, which needs nothing installed, or PostgreSQL, which is closer to a real service but
  must run inside the offline build container?
- Which file formats for the two sources: CSV for both, or raw FIX execution reports for the broker side,
  which would reuse what FIX Lens already decodes?
- How are users identified in a proof of concept: fixed accounts in configuration, or a real login?
- Is the page part of this product from the start, or does phase 1 to 2 ship with the API only?
- The harness gates run JavaScript tests today. A kit change is needed for Python tests, lint, mutation
  testing and a database; it must be built, reviewed and deployed before the first ticket.
