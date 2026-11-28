---
id: US-023
title: Check out a reserved tool with its condition
epic: E04
traces_to: [BR-005, BR-015, BR-011, NFR-001, NFR-004, NFR-006]
depends_on: [US-006, US-008, US-012, US-018, US-019, US-026, US-032]
components: [WebClient, ApiService, Lending, AllocationEngine, PrimaryDatabase, PilotEvidence, Localisation, POST /api/v1/loans, GET /api/v1/reservations, GET /api/v1/operations/{key}, Loan, ConditionRecord, Reservation, ReservationIssue, Allocation, Acknowledgement, ToolBlock, AuditEvent, IdempotencyRecord]
priority: Must
estimate: L
status: Draft
---

# US-023: Check out a reserved tool with its condition

**As a** volunteer, **I want** to check out a reserved tool with its condition, **so that** the loan starts with a complete record.

## Acceptance Criteria
- [ ] Given an eligible member with a collectable reservation and all required acknowledgements, when the volunteer confirms the borrower is present, chooses "no issue" or enters a condition note, confirms an allowed due date and saves, then one transaction creates the `Loan` (tool, borrower, actual and entry times, due date, recorder) and the outgoing `ConditionRecord` (result, time, recorder). It also marks the reservation collected, links the acknowledgements to the loan, writes the audit event, and updates the reservation's existing `Allocation` row with `loan_id` and period `[checkout date, due + 1)`.
- [ ] Given the check-out form, when it opens, then no condition result is preselected and "no issue" takes one action. If the volunteer saves without a result, or chooses "issue noted" without a note, nothing is saved and the entered data is kept.
- [ ] Given a blocked or retired tool, an open loan (including an exception loan), an ineligible member, an unresolved blocking reservation issue, a borrower who is not the reservation holder, a collection before the start date, or a due date that overlaps another allocation, when check-out is attempted, then it is refused with a specific reason and nothing is saved. This also holds when a block or cancellation commits at the same moment.
- [ ] Given a required acknowledgement of the current loan rules or published tool safety text is missing, or safety text is missing while `missing_safety_text_blocks` is true, when check-out is attempted, then it is refused with a reason that says what is missing.
- [ ] Given the response is lost after saving, when the client checks the operation or retries with the same idempotency key, then only one loan exists and the original result is returned. The screen shows "Saved", "Not saved" or "Result unknown". If the result cannot be checked, it directs the volunteer to the paper fallback. Reusing the key with a different payload returns 409.
- [ ] Given the technical design's test network and data volume, when check-out saves are load tested, then the client-measured p95 is under 3 s. Application screen time is recorded as `task_duration_ms`, so that, with observation, the NFR-004 targets can be checked: median under 30 s and no more than 15 s longer than the current method.

## Technical Notes
- `POST /api/v1/loans` (Volunteer, Coordinator) takes `CheckOut`: `tool_id`, `member_id`, `reservation_id`, `due_date`, `condition`, `borrower_present` and optional `task_duration_ms`.
- Follow the allocation write flow: reserve the idempotency key, lock `Member` and then `Tool`, check, then write. Only `AllocationEngine` writes `Allocation` and `ReservationIssue`.
- Late-return and missed-collection issues are rechecked live. A flagged reservation authorises check-out only after its blocking condition is gone.
- The exclusion constraint, the `guard_allocation` trigger and the `uq_loan_open` index back up the service checks. Map constraint violations to 409 with a reason code.
- The loan, condition record, reservation change, allocation change, acknowledgement links, audit event and idempotency result commit together.
- `WebClient` selects the tool by search or typed code. It keeps the idempotency key and operation type in `sessionStorage` until the result is known. Scanning (US-013) is not a prerequisite.
- Overdue status and availability are derived, not stored.

## Tasks
- [ ] Add `PrimaryDatabase` migrations and `Lending` models for `Loan` and `ConditionRecord`, including constraints and indexes, and connect `Allocation.loan_id` to the overdue and open-loan guards.
- [ ] Add the `AllocationEngine` operation that converts a reservation's allocation into a loan, with lock order, live issue rechecks and constraint-to-reason mapping.
- [ ] Implement `POST /api/v1/loans` for reserved check-out in `ApiService` and `Lending`: authorisation, eligibility and acknowledgement checks, condition validation, audit and idempotency.
- [ ] Add PostgreSQL integration tests in `Lending` and `AllocationEngine` for every refusal, parallel check-outs, a racing cancellation or block, repeated keys and the role matrix.
- [ ] Build the `WebClient` reserved check-out flow with Spanish and Catalan `Localisation` keys, specific refusal messages, kept form data and the three save states.
- [ ] Record check-out timing from `WebClient` as `PilotEvidence` (marking test transactions) and add the NFR-001 save-time test for `POST /api/v1/loans`.

## Open Questions
- Assumption: collection before the reservation start date is refused, as the technical design proposes until the site decides.
- Assumption: a different person cannot collect a reservation as the same loan (PRD-proposed). The system relies on the volunteer's `borrower_present` confirmation and cannot verify identity itself.
- Assumption: the due date defaults to the reservation end date. Whether the volunteer may shorten or extend it, within the lending rules, is not settled.
- Assumption: no collection is allowed after the reservation has been marked missed. The handling of late collection before that, including after the end date, depends on the missed-collection rule from Discovery.
- Assumption: collection hours do not by themselves refuse a desk check-out. Neither source says whether they should.
- Assumption: a processing restriction or objection does not have a settled effect on collecting an existing reservation. The design only says that restriction blocks new bookings, pending the controller's decision.
- Assumption: US-019 delivers the `Allocation` table, guard trigger, `ReservationIssue`, idempotency handling and the operation status endpoint, and US-032 delivers `ToolBlock`. If US-019 does not, this story becomes XL. Split out the shared transaction and idempotency foundation as separate work.
- Assumption: in-app timing alone does not meet NFR-004. The current-method baseline and acknowledgement time at the desk need observation, and required desk acknowledgement time counts in check-out time (PRD-proposed).
