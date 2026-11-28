---
id: US-021
title: Create or cancel a reservation for a member
epic: E03
traces_to: [BR-008, BR-011, NFR-006]
depends_on: [US-002, US-003, US-005, US-006, US-007, US-008, US-017, US-018, US-019, US-020]
components: [AllocationEngine, MemberPrivacy, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /members, POST /reservations, GET /reservations, "PATCH /reservations/{id}", "GET /operations/{key}", Member, Tool, LendingRuleVersion, Reservation, ReservationIssue, Allocation, IdempotencyRecord, AuditEvent]
creates: []
priority: Must
estimate: M
status: Draft
---

# US-021: Create or cancel a reservation for a member

**As a** volunteer, **I want** to create or cancel a reservation for a member, **so that** people who can't book online can still reserve.

## Acceptance Criteria
- [ ] Given an eligible member with no account, email or suitable phone, when a volunteer or coordinator selects them and reserves an available tool, then the reservation is saved for that member with origin `staff_assisted`, the staff account as creator and an audit event.
- [ ] Given an assisted booking that breaks eligibility, restriction, availability, block or lending-limit checks, when it is submitted, then it is refused with the same reason as a member booking. Staff have no override.
- [ ] Given a staff and a member request for overlapping dates on the same tool at the same time, when both are processed, then only one reservation is saved and the other gets 409.
- [ ] Given a member's active reservation, when staff select it and confirm cancellation, then it is cancelled and its allocation released, and the audit event names the staff account as actor.
- [ ] Given a signed-in member without a staff role, when they send another person's `member_id` or try to cancel another person's reservation, then the request is refused and nothing changes.
- [ ] Given a lost response to an assisted create or cancel, when it is checked or retried with the same key, then the action is applied at most once. If it cannot be checked, "Result unknown" is shown.

## Technical Notes
- Uses `GET /members` to select the member, `POST /reservations` with `member_id`, `GET /reservations` for staff and `PATCH /reservations/{id}` with `action: cancel`.
- The same `AllocationEngine` operations, `MemberPrivacy` checks, locks, constraint and guard as US-019 and US-020 apply. `Reservation.origin` is set by the server.
- Walk-ins are loans, recorded with `Loan.source = walk_in` by US-024. They are not created here.

## Tasks
- [ ] Extend the `AllocationEngine` and `ApiService` create path for staff-supplied `member_id`, server-set `staff_assisted` origin and actor auditing.
- [ ] Extend staff access in `GET /reservations` and cancellation in `PATCH /reservations/{id}`, showing only the member details needed at the desk.
- [ ] Build the desk flow in `WebClient` to select a member, book and cancel, showing the signed-in staff name, result states and `Localisation` keys.
- [ ] Add `IdentityAccess` and `AllocationEngine` tests for the role matrix, assisted members, every refusal, concurrent staff and member requests, and retries.

## Open Questions
- The API defines no member or tool filter for `GET /reservations`. Assumption: add an optional `member_id` filter for staff, ignored for no one: a member who sends another person's ID is refused. The technical design needs updating.
- Assumption: a volunteer or coordinator booking for their own member record gets origin `member`.
- Whether assisted advance bookings count as member reservations in the pilot measure (C-11) must be fixed before launch. This story keeps them distinct.
- How staff confirm that the member asked for the booking or cancellation is not settled. Assumption: no extra confirmation field is stored.
- How the member receives the booking details when they have no email or suitable phone is not settled.
