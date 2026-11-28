---
id: US-023
title: Check out a reserved tool with its condition
epic: E04
traces_to: [BR-005, BR-015, BR-011, NFR-001, NFR-004, NFR-006]
depends_on: [US-002, US-003, US-005, US-006, US-007, US-008, US-012, US-014, US-017, US-018, US-019, US-020, US-021, US-022, US-026]
components: [Lending, AllocationEngine, MemberPrivacy, Catalogue, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, POST /loans, GET /reservations, GET /tools, "GET /labels/{code}", "GET /operations/{key}", POST /acknowledgements, Tool, Member, LendingPoint, LendingRuleVersion, Reservation, ReservationIssue, Allocation, Loan, ToolBlock, ConditionRecord, Acknowledgement, TextVersion, IdempotencyRecord, AuditEvent]
creates: [POST /loans, ConditionRecord]
priority: Must
estimate: XL
status: Draft
---

# US-023: Check out a reserved tool with its condition

**As a** volunteer, **I want** to check out a reserved tool with its condition, **so that** the loan starts with a complete record.

## Acceptance Criteria
- [ ] Given an active reservation that may be collected today, an eligible borrower who is present and all required acknowledgements, when a volunteer or coordinator records the condition, confirms the due date and saves, then these are saved together: a loan (tool, borrower, actual and entry times, due date, recorder, source `reservation`), an `out` condition record, the reservation as `collected`, the acknowledgement links and an audit event. The same allocation row gains the loan and covers checkout date to due date, and a clear "Saved" result is shown.
- [ ] Given the check-out form, when it opens, then no condition is preselected and "no issue" takes one action. Saving with no condition, or with `issue_noted` and no note, is refused, and the entered data is kept.
- [ ] Given a blocked or retired tool, an ineligible borrower, any open loan on the tool, a conflicting allocation or exception, a missing acknowledgement of a current version, missing safety text when the rules say it blocks lending, or a reservation whose blocking condition remains (rechecked live for late return and missed collection), when check-out is attempted, then nothing is saved and the specific reason is shown.
- [ ] Given a collection before the reservation's start date, a borrower other than the reservation's member, `borrower_present` not true, a due date that breaks the lending rules or reaches another claim, or a member session, when check-out is attempted, then it is refused and nothing changes.
- [ ] Given a check-out racing a cancellation, a block, another check-out or an overlapping reservation, or a lost response retried with the same idempotency key, when processed, then no conflicting allocation or second open loan is created, and a repeat returns the original result. A reused key with a different payload gets 409. If the outcome cannot be checked, the app shows "Result unknown" and directs the volunteer to the paper fallback.
- [ ] Given the NFR-001 test conditions and timed desk tests, when reserved tools are checked out, then the client-measured 95th percentile save is under 3 s. The median check-out, including condition recording and any acknowledgement at the desk, is under 30 s and no more than 15 s longer than the current method. Acknowledgement time is also reported separately.

## Technical Notes
- Endpoint: `POST /api/v1/loans` with the `CheckOut` schema (`tool_id`, `member_id`, `reservation_id`, `due_date`, `condition`, `borrower_present`, `task_duration_ms`) and `Idempotency-Key`.
- The screen selects the tool through `GET /tools` or `GET /labels/{code}` and the reservation through `GET /reservations`. It records a missing acknowledgement through US-026 without losing the form. Camera scanning is US-013.
- Write order: reserve the idempotency key; lock `Member`, then `Tool`, with `FOR NO KEY UPDATE`; check permission, eligibility, restriction, tool state, blocks, open loans, rules, reservation issues and acknowledgements; then write. No external call is made under the lock.
- Only `AllocationEngine` writes `Allocation` and `ReservationIssue`. It converts the existing row to `[checkout date, due + 1)`. The `guard_allocation` trigger checks this gain of claim again.
- `Lending` owns `Loan` and `ConditionRecord` and uses the acknowledgement check from US-026 and the `MemberPrivacy` eligibility check from US-006.
- `Loan` and `ToolBlock` come from US-017. `original_due_date` equals `due_date` at check-out.
- Constraint violations return 409 with a specific reason code. A failed save keeps the form data.

## Tasks
- [ ] Add the `ConditionRecord` migration in `PrimaryDatabase`, with one record per loan and stage and the result checks.
- [ ] Implement the `AllocationEngine` collect operation: lock order, in-place `Allocation` conversion, due-date checks and live `ReservationIssue` rechecks.
- [ ] Implement the `Lending` check-out service: eligibility, safety-text rule, acknowledgement check and linking, `Loan`, `ConditionRecord` and `AuditEvent` in one transaction.
- [ ] Add `POST /loans` in `ApiService` with the staff-only `IdentityAccess` policy, `CheckOut` validation, `IdempotencyRecord` handling and reason codes.
- [ ] Build the reserved check-out screen in `WebClient`: tool and reservation selection, acknowledgement step, condition, due date, the three result states and `Localisation` keys.
- [ ] Add PostgreSQL tests for `AllocationEngine` and `Lending`: collection racing cancellation, block and reservation, parallel check-outs, retries, refusal reasons, role access and daylight-saving days.
- [ ] Measure `POST /loans` save time under load, and run timed desk tests of the `WebClient` flow against a recorded baseline.

## Open Questions
- This is XL. Proposed split: (1) condition schema, collect operation, API and database tests; (2) desk screen, retry states and timing tests. Add the new story IDs to the PRD story map before splitting.
- Build order: US-026 comes before this story despite its higher number, because check-out requires acknowledgement. Assumption: the proposed rule that acknowledgement is required before check-out is accepted.
- Assumption: collection before the start date is refused, as the design says, until the site decides. Collection after the reservation's end date is also refused; this is not settled.
- Assumption: once the missed-collection rule has passed, check-out against that reservation is refused, even if it is not yet marked missed. Whether staff can override this or must use a walk-in needs a Discovery decision.
- Assumption: any open reservation issue refuses check-out until it is resolved or its cause is gone. As in US-022, a `rule_change` issue that staff have kept allows collection.
- Assumption: the due date defaults to the reservation's end date. It may be shortened, or extended within `max_loan_days` if nothing conflicts. Whether extension is allowed, and how the limit is counted, is not settled.
- Assumption: a processing restriction refuses check-out, as it refuses new bookings. The controller must confirm this.
- Whether collection hours restrict when a check-out can be saved is not settled. Assumption: they do not.
- A safety concern found at check-out is not part of this flow. Assumption: the volunteer does not lend the tool and applies a block through US-032.
- Who may collect for a borrower needs confirmation. The PRD proposes that a different person cannot collect on the same loan.
- Assumption: this story only accepts `task_duration_ms` and checks timing by observation. `PilotEvidence` does not exist yet, so US-063 decides how timings are stored.
- A current-method baseline is needed for the 15 s comparison.
- Wrong tool selection is corrected through US-041.
