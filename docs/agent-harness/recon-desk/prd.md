# Product Requirements Document: Recon Desk

**Product:** Recon Desk
**Version:** 1.0 (Proof of Concept)
**Status:** v1.0 approved by Ubay Gonzalez on 2026-12-01 ("yes"), with the eight decisions of its draft.
**Idea canvas:** `01-ideation/recon-desk.md`, approved by Ubay Gonzalez on 2026-12-01 ("postgres instead of sqlite, the rest is fine"): PostgreSQL, CSV for both sources, fixed accounts in configuration, the API first and the page in phase 3.
**Analyses and BRD:** not written. This is an internal proof of concept chosen to test the agent delivery harness on a backend service; the PRD follows the idea canvas directly.

## Product Overview

Recon Desk is a service that compares two records of the same executions: the broker's (a drop copy) and the firm's own (an export of the order system). It stores both, pairs them, and lists every execution that is missing on one side or differs between the two, so that an operator can investigate and close each difference with a recorded reason.

### Words used in this document

- **Source:** where a record comes from. There are two: `broker` and `internal`.
- **Execution:** one fill of an order. Within a source it is identified by its **key**: broker, trade date and execution id.
- **Record:** one row of a loaded file. A record creates an execution, corrects one or cancels one.
- **Live execution:** an execution as it stands after every correction and cancellation loaded so far. A cancelled execution is not live.
- **Pair:** a live execution of each source with the same key.
- **Break:** an execution key on which the two sources do not agree.
- **Day:** one trade date for one broker.

### Scope (Proof of Concept)

- **Service:** a Python service with an HTTP API that speaks JSON. It keeps its data in PostgreSQL.
- **Input:** CSV files, one source per file, loaded through the API.
- **Matching:** a background job, started by each load. Nobody has to ask for it.
- **Output:** the breaks, the pairs and a report per day, through the API; from phase 3, a web page on the same API.
- **Users:** two fixed accounts, an operator and a viewer.
- **Data:** synthetic only.
- **Limits:** a file of at most 20,971,520 bytes and 100,000 records.

### Out of Scope (Proof of Concept)

- Live FIX connections, and any connection to a real broker or order system. The service makes no outbound network connection.
- Real trade data.
- Positions, cash, fees, commissions and settlement instructions.
- Allocations: one execution split over several accounts.
- Sources other than the two named, and formats other than CSV.
- Creating, changing or removing accounts through the service.
- Currency conversion. A currency is compared as text.

## File Format

Both sources use the same columns. The first line is the header; the columns may come in any order.

| Column | Required | Content |
|---|---|---|
| `record_type` | yes | `NEW`, `CORRECT` or `CANCEL` |
| `broker` | yes | 1 to 16 characters from `A-Z`, `0-9`, `_` |
| `trade_date` | yes | `YYYY-MM-DD`, a real calendar date |
| `exec_id` | yes | 1 to 64 printable ASCII characters, no spaces |
| `ref_exec_id` | for `CORRECT` and `CANCEL` | the `exec_id` of the execution it refers to; empty for `NEW` |
| `order_id` | for `NEW` and `CORRECT` | 1 to 64 printable ASCII characters, no spaces |
| `side` | for `NEW` and `CORRECT` | `BUY`, `SELL` or `SELL_SHORT` |
| `symbol` | for `NEW` and `CORRECT` | 1 to 32 printable ASCII characters, no spaces |
| `quantity` | for `NEW` and `CORRECT` | a decimal greater than zero |
| `price` | for `NEW` and `CORRECT` | a decimal, zero or greater |
| `currency` | for `NEW` and `CORRECT` | three letters `A-Z` |
| `executed_at` | for `NEW` and `CORRECT` | `YYYY-MM-DDTHH:MM:SS` with optional fraction, ending in `Z` |

A decimal is digits with at most one point and no sign, exponent, space or thousands separator; at most 18 digits before the point and 8 after.

## User Stories

### Phase 1: load, store, match, list

#### US-001: Load a file of executions

**As an** operator
**I want to** load a CSV file from one source
**So that** its executions are stored and compared without further work from me

**Acceptance Criteria:**

- AC-001: An operator loads a file by naming its source and sending its content. The answer gives the load an id and says how many records were accepted, how many were repeats and how many were rejected.
- AC-002: A record that breaks the file format is rejected with its line number, the column and a reason a person can act on. The other records of the file are still loaded.
- AC-003: A file is refused whole, and nothing of it is stored, when it is not valid UTF-8, when its header lacks a required column or names a column twice, when it is empty, or when it is over a limit. The answer says which.
- AC-004: A record identical in every column to one already stored for the same source is a repeat: it is counted, not stored again, and changes nothing. Loading the same file twice therefore changes nothing the second time.
- AC-005: A `NEW` record whose key is already used in the same source by an execution with different content is rejected with the reason that it conflicts with an execution already loaded.
- AC-006: Every load is kept: its id, source, the account that loaded it, when, the name given to the file, and its three counts. The rejected records of a load can be read back with their reasons.
- AC-007: Quantities and prices are stored and returned exactly as decimals. `100`, `100.0` and `100.00` are the same value. No value passes through binary floating point.
- AC-008: The source named must be `broker` or `internal`; anything else is refused.

#### US-002: Match the two sides

**As an** operator
**I want** the service to pair the two sources by itself
**So that** I only look at what does not agree

**Acceptance Criteria:**

- AC-010: After a load, every day the load touched is matched again without any request. Until that is done the day says it is being matched, and afterwards it says when it was last matched.
- AC-011: A live execution of each source with the same key is a pair.
- AC-012: A pair agrees when order id, side, symbol and currency are the same text, and quantity and price are the same value.
- AC-013: Matching a day twice with no new data gives the same pairs and the same breaks, with the same ids.
- AC-014: A load that fails or a matching run that is interrupted leaves no day half matched: a reader sees the result of the last complete run.

#### US-003: See the breaks

**As an** operator
**I want** a list of the breaks of a day
**So that** I know what to investigate

**Acceptance Criteria:**

- AC-020: A live broker execution with no internal execution of the same key is a break of type `MISSING_INTERNAL`. The opposite is `MISSING_BROKER`.
- AC-021: A pair that does not agree is a break of type `MISMATCH`. It names every field that differs, with the value of each side.
- AC-022: There is at most one break per key. A break carries its key, type, state, both executions where they exist, and when it was opened.
- AC-023: Breaks can be listed by day, by type and by state, a page at a time in a stable order, with the total count.
- AC-024: When later data makes the two sides agree, or removes the execution from both, the break closes itself with the reason `RESOLVED_BY_DATA`. Its history is kept.
- AC-025: A day gives its counts: live executions per source, pairs that agree, and open breaks per type.

#### US-004: Two accounts

**As the** owner of the service
**I want** two fixed accounts
**So that** only an operator can change anything

**Acceptance Criteria:**

- AC-030: Every request except the health check must come from one of the two configured accounts. A request with no or wrong credentials is refused, and the refusal does not say which of the two was wrong.
- AC-031: The viewer can read everything the operator can read. Any request that would change something is refused for the viewer, and changes nothing.
- AC-032: The accounts and their passwords come from configuration when the service starts. A password is never written to a log, an answer or the database in a form that can be read back.
- AC-033: The service does not start when an account is missing from its configuration, and says which.

### Phase 2: corrections, tolerance, late data

#### US-005: Corrections and cancellations

- AC-040: A `CORRECT` record replaces the content of the live execution its `ref_exec_id` names, in the same source, broker and trade date. The execution keeps its key: later records refer to it by the original id or by the id of any of its corrections.
- AC-041: A `CANCEL` record makes that execution no longer live.
- AC-042: A `CORRECT` or `CANCEL` whose reference is unknown in its source is held, not rejected: it is applied as soon as the execution it names is loaded, in the same file or a later one. Held records are listed per day.
- AC-043: A `CORRECT` or `CANCEL` of an execution that is already cancelled is rejected with that reason.
- AC-044: Every version of an execution is kept and can be read in order, each with the load it came from.

#### US-006: Price tolerance

- AC-050: Each broker may have a price tolerance, a decimal of zero or more, set by an operator. Without one it is zero.
- AC-051: Prices agree when they differ by no more than the tolerance. A pair that agrees only thanks to the tolerance says so and gives the difference.
- AC-052: Changing a tolerance matches again every day of that broker that is not signed off (US-008), and records who changed it, when, and the old and new values.
- AC-053: Quantity has no tolerance.

#### US-007: The same execution under two ids

- AC-060: When, for one day, exactly one unpaired broker execution and exactly one unpaired internal execution agree on order id, side, symbol, currency, quantity and price (within tolerance), the two breaks each name the other as a suggested pair.
- AC-061: An operator can confirm a suggestion. The two executions then count as a pair that agrees, both breaks close with the reason `PAIRED_BY_OPERATOR`, and the confirmation survives later matching runs for as long as both executions stay as they were.
- AC-062: When more than one execution on either side would fit, nothing is suggested.

#### US-008: Sign-off and late data

- AC-070: An operator can sign off a day that has no open break. The sign-off records who and when.
- AC-071: A day with an open break cannot be signed off; the refusal gives the count.
- AC-072: A record loaded for a signed-off day is accepted and matched. If it changes any pair or break, the day is marked changed after sign-off, with the load that did it, and the breaks it opens are marked late.
- AC-073: An operator can sign off again a day changed after sign-off, under the rule of AC-071. Every sign-off is kept.

### Phase 3: resolving, report, page

#### US-009: Work a break

- AC-080: An operator can take a break, release it, and add notes to it. A note is text of 1 to 2,000 characters.
- AC-081: An operator can close an open break with one of the reasons `ACCEPTED`, `FIXED_AT_SOURCE`, `NOT_A_BREAK`, and a note, which is required.
- AC-082: An operator can reopen a break closed by an operator.
- AC-083: When the data of a break closed by an operator changes afterwards, so that its type or its differing fields are no longer what was closed, the break reopens by itself and says why.
- AC-084: The history of a break lists everything that happened to it in order: opened, taken, released, noted, closed, reopened, each with the account and the time. The service's own actions are listed as the service's.
- AC-085: Two operators' requests that change the same break at the same moment cannot both succeed on the same state: the second is refused and told the break has changed.

#### US-010: The daily report

- AC-090: The report of a day gives: records loaded, repeated and rejected per source; live executions per source; pairs that agree, and how many of them thanks to tolerance or to an operator; breaks open per type; breaks closed per reason; whether the day is signed off, by whom and when, and whether it changed afterwards.
- AC-091: The report can be had as JSON and as a CSV file with the same figures.
- AC-092: A report across days gives the same figures per day for a broker and a range of at most 366 trade dates.

#### US-011: A page

- AC-100: A page served by the service lets an operator sign in, load a file, see the days, open a day's breaks, filter them by type and state, open a break with its two executions side by side and the differing fields marked, and take, note, close and reopen it.
- AC-101: The viewer sees the same page with no control that changes anything.
- AC-102: The page uses only the API of this document. It loads nothing from another host.
- AC-103: Every value that came from a file is shown as text, never as markup.

### Phase 4: packaged, at size

#### US-012: Runs as a container

- AC-110: The service is delivered as a container image that starts with the address of a PostgreSQL database and the two accounts in its configuration, and brings the database schema to the current version by itself.
- AC-111: Starting a newer version on the data of any earlier delivered version keeps every load, execution, break and history.
- AC-112: A health check, open without credentials, says whether the service can reach its database and whether the matching job is alive. It reveals nothing else.
- AC-113: When the service stops in the middle of a load or a matching run and starts again, no record is lost or stored twice, and every day touched is matched again.

#### US-013: A full day

- AC-120: Two files of 100,000 records each for one day, 1% of them breaks, are loaded and matched in under 120 seconds on the lab machine, and the first page of breaks answers in under 1 second.
- AC-121: While a day is being matched, requests that read another day are answered.

## Technical Requirements

### TR-001: Storage

All state is in PostgreSQL. Schema changes are versioned migrations that run forwards only. No state is kept in the service's memory or on its disk between requests, except work in progress that can be done again.

### TR-002: Exactness and time

Decimals are exact everywhere (AC-007). Every time is stored and returned in UTC.

### TR-003: The API

JSON over HTTP. Errors use one shape with a stable code and a message for a person. Lists are paged in a stable order. The API is described in a machine-readable document that the service serves and that is checked against its behaviour.

### TR-004: Security

No secret in the repository, the image, a log or an answer. Requests are checked for size before they are read whole. Database access never builds a statement from text that came from a request or a file. The service makes no outbound connection.

### TR-005: Background work

Matching runs outside the request that caused it. A piece of work that fails is tried again, and after repeated failure is reported on the day and on the health check rather than lost.

### TR-006: Tests and tooling

Python 3.12. Tests run with pytest against a real PostgreSQL inside the build container, with no network. Lint and format with ruff. Mutation testing on the changed lines.

## Success Metrics

- **North star:** share of a synthetic day's executions matched with no person involved.
- **For the harness pilot:** tickets landed with no fix pass and no stop for a person; hidden acceptance tests passing; billed model spend; time per ticket. Compared with the FIX Lens figures.

## Delivery Plan

| Phase | Stories | Rough size |
|---|---|---|
| 1 | US-001 to US-004 | 10 to 12 tickets |
| 2 | US-005 to US-008 | 8 to 10 tickets |
| 3 | US-009 to US-011 | 10 to 12 tickets |
| 4 | US-012, US-013 | 4 to 6 tickets |

Each phase gets its technical design sections and its tickets when the one before has landed. The first ticket of phase 1 is the skeleton: the service, the database, one migration, the health check and the test setup.

## Risks and Mitigations

- **The harness has only been proven on JavaScript.** The kit already has Python gates (pytest, ruff, mutmut) from its test fixture, but they have not run a real product. Mitigation: the skeleton ticket is small and proves the gates before anything depends on them.
- **PostgreSQL in an offline build container.** The image must carry PostgreSQL and every Python dependency, since nothing can be downloaded during a ticket. Mitigation: a kit change, built and reviewed as a job, deployed by Ubay before the first ticket; dependencies are fixed in the technical design and adding one later is a design change.
- **Tests that depend on timing.** The background job makes it easy to write tests that pass or fail by luck. Mitigation: the design gives tests a way to wait for a day to be matched, and no test may sleep for a fixed time.
- **Hidden tests tied to internals.** Mitigation: hidden tests use only the HTTP API and the file format of this document.
- **Mutation testing against a database is slow.** Mitigation: measure on the skeleton ticket and set the time cap from that.

## Decisions taken in this draft

Approving the PRD approves these. Each can be changed.

1. No analyses or BRD for this product; the PRD follows the canvas.
2. An execution is identified by broker, trade date and execution id, per source.
3. One break per key, of three types; a mismatch lists its fields rather than being one break per field.
4. A break closes itself when the data comes to agree, and reopens itself when data changes after an operator closed it.
5. Quantity must agree exactly; only price has a tolerance, per broker.
6. A day is signed off by an operator, and data arriving afterwards is accepted and flagged, not refused.
7. Limits: 20,971,520 bytes and 100,000 records per file; the phase 4 target of AC-120.
8. Credentials are two fixed accounts given at start; how they are sent is for the technical design.

## Approvals

- v1.0: Ubay Gonzalez, 2026-12-01 ("yes").
