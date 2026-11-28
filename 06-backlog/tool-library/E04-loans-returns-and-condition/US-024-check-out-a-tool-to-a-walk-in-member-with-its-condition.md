---
id: US-024
title: Check out a tool to a walk-in member with its condition
epic: E04
traces_to: [BR-005, BR-008, BR-015, NFR-004, NFR-006]
depends_on: [US-002, US-003, US-005, US-006, US-007, US-008, US-012, US-014, US-017, US-018, US-019, US-023, US-026]
components: [Lending, AllocationEngine, MemberPrivacy, Catalogue, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, POST /loans, GET /members, GET /tools, "GET /labels/{code}", "GET /operations/{key}", POST /acknowledgements, Tool, Member, LendingPoint, LendingRuleVersion, Reservation, Allocation, Loan, ToolBlock, ConditionRecord, Acknowledgement, TextVersion, IdempotencyRecord, AuditEvent]
creates: []
priority: Must
estimate: M
status: Draft
---

# US-024: Check out a tool to a walk-in member with its condition

**As a** volunteer, **I want** to check out a tool to a walk-in member with its condition, **so that** unreserved loans update availability too.

## Acceptance Criteria
- [ ] Given an available tool and an eligible member who is present, including one with no account or email, with the required acknowledgements, when a volunteer or coordinator records the condition and due date and saves, then a loan with source `walk_in` and no reservation, an `out` condition record, a new allocation from today to the due date and an audit event are saved together. Availability then shows those dates as unavailable.
- [ ] Given a future reservation on the tool, when the walk-in due date is on or after its start date, then check-out is refused with the conflict reason and the reservation is unchanged. A due date before that start date is accepted if it meets the lending rules.
- [ ] Given a blocked or retired tool, a tool with any open loan or a claim covering today, an ineligible member, a missing acknowledgement, missing safety text when the rules say it blocks lending, a due date that breaks the rules, or a missing or incomplete condition, when check-out is attempted, then nothing is saved, the specific reason is shown and the entered data is kept.
- [ ] Given a walk-in sent at the same time as an overlapping reservation, a block or another check-out of the tool, when processed, then they run one after the other and no conflicting allocation or second open loan results. A block saved first refuses the loan.
- [ ] Given a lost response, when the same request is retried with the same idempotency key, then only one loan exists and the original result is returned. If the outcome cannot be checked, the app shows "Result unknown" and directs the volunteer to the paper fallback.
- [ ] Given timed desk tests with registered members, when walk-ins are checked out, then the median, including condition recording and any acknowledgement at the desk, is under 30 s and no more than 15 s longer than the current method. Acknowledgement time is also reported separately.

## Technical Notes
- Endpoint: `POST /api/v1/loans` from US-023, without `reservation_id`.
- The member is selected through `GET /members`. Show only the data the desk task needs.
- `AllocationEngine` creates `[today, due + 1)` using the `LendingPoint` time zone, with the same lock order and guards as reserved check-out.
- `Loan.source = walk_in` keeps walk-ins separate from reservations for the pilot's reservation-share measure. No `Reservation` row is created.
- An assisted member's notice record comes from US-005. Assisted acknowledgement uses US-026.

## Tasks
- [ ] Add the walk-in claim operation to `AllocationEngine`, with next-reservation, due-date and lending-rule checks.
- [ ] Extend the `Lending` check-out service and `POST /loans` in `ApiService` for requests without a reservation, reusing eligibility, acknowledgement, idempotency and `AuditEvent` handling.
- [ ] Add the walk-in path to the `WebClient` check-out screen: member search, tool selection, due date and condition, with `Localisation` keys.
- [ ] Add PostgreSQL tests for `AllocationEngine`: walk-in against reservation, block and check-out races, due-date boundaries, daylight-saving days and retries.
- [ ] Run and record timed desk tests of the walk-in flow in `WebClient`.

## Open Questions
- Assumption: if the member holds a reservation for this tool that starts today, the volunteer must use reserved check-out. A walk-in never bypasses a flagged reservation, including the member's own.
- Whether the active-reservation limit, or a separate limit on open loans, applies to walk-ins is not settled. Assumption: the reservation limit does not apply and no loan-count limit is added.
- Assumption: `max_loan_days` limits the inclusive number of days from checkout date to due date. Confirm this, and whether collection hours restrict due dates.
- Assumption: a processing restriction refuses a walk-in loan. The controller must confirm this.
- A person with no member record must first be given the privacy notice, added through US-005 and marked eligible through US-006. Assumption: the 30 s target covers members who are already registered.
- Same-day reissue after a real check-in is tested in US-025.
