---
id: US-024
title: Check out a tool to a walk-in member with its condition
epic: E04
traces_to: [BR-005, BR-008, BR-015, NFR-001, NFR-004, NFR-006]
depends_on: [US-005, US-023]
components: [WebClient, ApiService, Lending, AllocationEngine, PrimaryDatabase, PilotEvidence, Localisation, POST /api/v1/loans, GET /api/v1/members, GET /api/v1/operations/{key}, Loan, ConditionRecord, Allocation, Member, Acknowledgement, AuditEvent, IdempotencyRecord]
priority: Must
estimate: M
status: Draft
---

# US-024: Check out a tool to a walk-in member with its condition

**As a** volunteer, **I want** to check out a tool to a walk-in member with its condition, **so that** unreserved loans update availability too.

## Acceptance Criteria
- [ ] Given an available tool and an eligible member, with or without an account, who is present and has the required acknowledgements, when the volunteer records the condition, confirms an allowed due date and saves, then a `Loan` with source `walk_in` and no reservation, its outgoing `ConditionRecord` and an `Allocation` for `[today, due + 1)` are saved together. Availability shows those dates as unavailable without showing who has the tool.
- [ ] Given a later reservation for the tool, when the walk-in due date reaches its start date, then check-out is refused and nothing is saved. A due date ending before that start date is accepted if the other rules pass.
- [ ] Given a blocked, retired or unreturned tool, an overlapping live allocation (including an exception allocation), an ineligible member, a missing acknowledgement, a due date outside the lending rules, or no condition result, when the volunteer saves, then check-out is refused with a specific reason, nothing is saved and the entered data is kept.
- [ ] Given a tool returned earlier today, when its check-in has been saved and no conflicting reservation or block exists, then a walk-in check-out on the same day succeeds.
- [ ] Given a walk-in and a reservation or second walk-in submitted at the same time for overlapping dates, when both are processed, then only one creates an allocation and the other gets a conflict response. A retry with the same idempotency key creates no duplicate loan.
- [ ] Given the technical design's test network and data volume, when walk-in saves are load tested, then the client-measured p95 is under 3 s. Screen time is recorded separately for walk-ins, so that, with observation, the NFR-004 check-out targets can be checked.

## Technical Notes
- Uses `POST /api/v1/loans` without `reservation_id`. The member is found through `GET /api/v1/members`.
- `AllocationEngine` creates a new `Allocation` using the same `Member`-then-`Tool` lock order and guards as US-023.
- `Loan.source = walk_in` records the origin. No `Reservation` is created, so walk-ins stay out of the member reservation share.
- Member search results should show only what the desk task needs.
- Dates use the lending point's local time zone. Include daylight-saving days in tests.

## Tasks
- [ ] Add the `AllocationEngine` walk-in allocation operation with lending-rule, next-reservation and conflict checks.
- [ ] Extend `Lending` and `POST /api/v1/loans` for walk-in check-out, reusing condition, eligibility, acknowledgement, audit and idempotency handling.
- [ ] Add `Lending` and `AllocationEngine` integration tests for walk-in against reservation, parallel walk-ins, overdue and exception cases, same-day reissue, daylight-saving days and repeated submissions.
- [ ] Add the `WebClient` walk-in flow (tool, member, condition, due date), including assisted members and Spanish and Catalan `Localisation` keys.
- [ ] Add walk-in `PilotEvidence` timing and include walk-ins in the NFR-001 save-time test.

## Open Questions
- Assumption: only the maximum loan length is known to limit a walk-in due date. Whether `max_active_reservations`, other booking limits or collection hours also apply is not settled.
- Assumption: if the selected member holds a collectable reservation for this tool, the volunteer must use the reserved check-out (US-023), so the reservation is not counted twice.
- Assumption: a person without a member record must be registered first (US-005), with the privacy notice and an eligibility record (US-006, a prerequisite through US-023). The time this takes is outside the 30 s check-out target, which needs confirming before measurement.
- Assumption: a processing restriction blocks a walk-in as a new booking. The controller still needs to decide this.
