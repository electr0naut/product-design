---
id: US-021
title: Reserve or cancel for a member
epic: E03
traces_to: [BR-008, BR-011, NFR-006]
depends_on: [US-005, US-006, US-019, US-020]
components: [WebClient, ApiService, AllocationEngine, MemberPrivacy, IdentityAccess, EG-Reservations, EG-Members, GET /members, GET /reservations, POST /reservations, "PATCH /reservations/{id}", Member, Reservation, ReservationIssue, Allocation, AuditEvent, IdempotencyRecord]
priority: Must
estimate: M
status: Draft
---

# US-021: Reserve or cancel for a member

**As a** volunteer, **I want** to create or cancel a reservation for a member, **so that** people who can't book online can still reserve.

## Acceptance Criteria
- [ ] Given an eligible member with no account, email or suitable phone, when a volunteer selects them and reserves an available tool, then the reservation is saved for that member with origin `staff_assisted`, the volunteer as creator and an attributed audit event.
- [ ] Given a member has an active reservation, when a volunteer cancels it for them, then it is cancelled, its allocation is released and the audit event names the volunteer.
- [ ] Given the member is ineligible or restricted, the tool is blocked, retired or overdue, or the dates conflict or break a lending rule, when a volunteer tries to book, then the same server checks as member booking refuse it with a specific reason. No override is offered.
- [ ] Given a volunteer and a member, or two volunteers, request overlapping dates at the same time, when both requests are processed, then only one reservation is saved and the other gets 409.
- [ ] Given a signed-in member who is not staff, when they send another person's `member_id` or try to cancel another person's reservation, then the server refuses and nothing changes.
- [ ] Given a save fails or its result is unknown, when the volunteer retries with the same key, then the selected member and dates are kept and no duplicate reservation or repeated cancellation occurs.

## Technical Notes
- Uses `POST /reservations` with `member_id` (staff only) and `PATCH /reservations/{id}` with `action: cancel`.
- `AllocationEngine` applies the same transaction, lock order and guards as US-019. The only differences are authorisation, `origin` and the actor.
- `GET /members` finds the member. Show only the member data needed for the desk task.
- `WebClient` shows who is signed in, which matters on shared phones.
- Coordinators have the same ability.

## Tasks
- [ ] Add staff-acting-for-member authorisation and `staff_assisted` origin to reservation creation in `ApiService` and `AllocationEngine`.
- [ ] Add staff cancellation and a member-filtered staff view of reservations to `ApiService`, with attributed audit.
- [ ] Build the desk flow in `WebClient` to select a member, tool and dates, review the rules and confirm, with the signed-in name visible.
- [ ] Build the member's reservation list and cancel action for staff in `WebClient`.
- [ ] Add tests for the role matrix, members without accounts, refusal cases, retries and concurrent staff and member requests.

## Open Questions
- Assumption: the technical design's `GET /reservations` has no member filter. This story adds a staff-only `member_id` filter, which needs an agreed API specification change.
- Whether `staff_assisted` advance bookings count as member reservations (C-11) must be fixed before launch. This story only records the origin.
- Assumption: a volunteer reserving for their own linked member record is recorded as `member`. This is not settled.
- Assumption: recording how or when the member asked for the booking or cancellation is not required. `ReservationPatch` has optional `contact_method` and `outcome` fields, but no rule says when they must be filled in.
- Changing dates is not part of this story. US-022 covers changes to flagged reservations. Changes to unflagged reservations are not specified for it.
