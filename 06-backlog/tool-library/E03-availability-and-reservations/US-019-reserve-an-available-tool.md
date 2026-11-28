---
id: US-019
title: Reserve an available tool
epic: E03
traces_to: [BR-010, BR-011, NFR-001, NFR-004, NFR-006]
depends_on: [US-002, US-006, US-017, US-018]
components: [WebClient, ApiService, AllocationEngine, IdentityAccess, MemberPrivacy, PrimaryDatabase, EG-Reservations, POST /reservations, "GET /operations/{key}", Reservation, Allocation, IdempotencyRecord, AuditEvent, Member, Tool, Loan, ToolBlock, LendingRuleVersion]
priority: Must
estimate: XL
status: Draft
---

# US-019: Reserve an available tool

**As a** member, **I want** to reserve an available tool from my phone, **so that** it is held for my dates.

## Acceptance Criteria
- [ ] Given an eligible adult member and an active tool that is available for dates within the lending rules, when they review the collection and return rules and confirm, then one reservation (origin `member`, with the current rule version) and its allocation are saved with an audit event. The screen shows "Saved", and those dates become unavailable.
- [ ] Given two simultaneous requests for overlapping dates on the same tool, when both are processed, then only one is saved. The other gets 409, is told the dates are no longer available and sees current availability. Direct overlapping database writes are also rejected.
- [ ] Given a tool is blocked, retired, held by an overdue loan (for any date) or covered by a conflicting exception allocation, when a member tries to reserve it, then the server refuses with 409 and a specific reason code that reveals no identity. Nothing is saved.
- [ ] Given the member is ineligible or has restricted processing, or the request breaks a booking limit or lending rule, when they submit, then the server refuses it with a specific reason, even if the client's controls were bypassed. The entered dates are kept. A member cannot book for another member.
- [ ] Given the response to a submission is lost, when the client checks the operation or retries with the same idempotency key, then at most one reservation exists and the original result is returned. Reusing the key with a different payload returns 409. Until the result is known, the screen shows "Result unknown", not "Saved" or "Not saved".
- [ ] Given a registered member on the design's test conditions, when reservations are timed, then the median task takes under 1 minute and the 95th percentile save, measured from the client, is under 3 s.

## Technical Notes
- `POST /reservations` (`ReservationCreate`) goes through `AllocationEngine`, the only writer of `Allocation`.
- One transaction follows the design's allocation write flow: reserve the idempotency key, lock `Member` then `Tool` (`FOR NO KEY UPDATE`), check, write, then commit the reservation, allocation, audit event and idempotency result together. No external calls are made while the lock is held.
- `integrity.sql` provides `allocation_no_overlap` and the `guard_allocation` trigger. Constraint violations map to 409. The trigger does not check eligibility or lending rules, so the service must.
- `WebClient` always sends `Idempotency-Key` and the CSRF token. It keeps the key and operation type in `sessionStorage` until the result is known. Keys last 72 hours (design choice).
- The runtime database role cannot disable triggers or delete `Allocation` rows.
- Acknowledgement is checked at check-out, not when reserving.

## Tasks
- [ ] Add the `btree_gist` exclusion constraint, `guard_allocation` trigger and database role restrictions to `PrimaryDatabase`, with direct-write tests.
- [ ] Add `IdempotencyRecord` handling and `GET /operations/{key}` (own keys only) to `ApiService`, with tests for lost responses, repeated keys and changed payloads.
- [ ] Implement reservation creation in `AllocationEngine`, with lock order, eligibility, restriction, tool state, block, overdue and open-loan checks, audit and safe single retry after a deadlock.
- [ ] Enforce the applicable `LendingRuleVersion` limits in `AllocationEngine`, with tests for boundary dates and daylight-saving days.
- [ ] Expose `POST /reservations` in `ApiService`, with ownership, CSRF and reason-code mapping.
- [ ] Build the accessible choose, review and confirm flow in `WebClient`, with translatable reasons, kept input and the three result states.
- [ ] Add PostgreSQL concurrency tests for parallel requests on one tool and parallel requests by one member at the booking limit.
- [ ] Run and record the NFR-001 save test and the NFR-004 reservation timing.

## Open Questions
- Too large for 3 days (XL). Assumption: split it into (a) database guards with direct-write tests, 1–3 days; (b) idempotency and operation status; (c) `AllocationEngine` rules, `POST /reservations` and concurrency tests; and (d) the `WebClient` flow and timing measurements. Do them in the order a, b, c, d, and re-estimate each part. New story IDs need a PRD story map update. Do not release the endpoint before (a) to (c) pass.
- Assumption: past start dates are refused, and same-day starts are allowed. The effect of collection hours on start, end and same-day booking is not settled.
- It is not settled how `max_advance_days` is measured, whether `max_loan_days` counts both inclusive dates (assumed yes), or which reservations or loans count towards `max_active_reservations`. Confirm in Discovery.
- Assumption: refusing every new booking while a loan is overdue follows the design but needs Discovery confirmation. Any relaxation must change the guard and its tests.
- Assumption: restriction blocks new bookings, as the design proposes, pending the controller's decision. How a recorded objection affects booking is not settled.
- It is not settled whether missing safety text, which can block check-out, should also block reservation. Assumption: it does not block reservation.
- Whole-day reservations are a PRD proposal that needs confirmation. The booking rules that Discovery defines may change this estimate.
