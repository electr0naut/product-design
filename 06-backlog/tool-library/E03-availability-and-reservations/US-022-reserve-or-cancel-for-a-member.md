---
id: US-022
title: Reserve or cancel for a member
epic: E03
traces_to: [BR-005, NFR-005, NFR-013]
depends_on: [US-005, US-019, US-020, US-021]
components: [Reservation Module, Availability Engine, Web Client, API Application, Member Module, Audit Module, /api/reservations, /api/reservations/{id}/cancel, /api/members, /api/tools/{id}/availability, Reservation, Allocation, Member, IdempotencyKey, AuditEvent]
creates: []
priority: Must
estimate: M
status: Draft
---

# US-022: Reserve or cancel for a member

**As a** volunteer, **I want** to reserve or cancel for a member, **so that** people without a smartphone or email can still book.

## Acceptance Criteria
- [ ] Given a member record with or without a sign-in account or email, when a volunteer selects it, a tool and an available date and confirms, then the reservation is created for that member under the same rules and conflict checks as self-service
- [ ] Given an assisted reservation, when it is saved, then it records the volunteer as creator and their role, so it can be told apart from self-service, and the audit event is attributed and timestamped
- [ ] Given a volunteer viewing a member's reservations, when they cancel an active one, then it is cancelled, its allocation is released and the audit event names the volunteer
- [ ] Given a missing or unknown member, or a period that was taken in the meantime, when the volunteer confirms, then nothing is saved, the reason is shown and the entered choices are kept
- [ ] Given a signed-in member, when they send another person's `member_id`, then they cannot create or cancel a reservation for that person
- [ ] Given a registered member and a trained volunteer, when timed tests of an assisted reservation are run, then the median is under 1 minute

## Technical Notes
- Uses `POST` and `GET /api/reservations` with `member_id`, and `/api/reservations/{id}/cancel`. Administrators have volunteer capabilities.
- Member lookup uses `/api/members`. Search queries can contain names and must not be logged.
- `Reservation.created_by` and `created_by_role` hold the attribution.

## Tasks
- [ ] Extend the Reservation Module and `/api/reservations` to let volunteers create and list reservations for a selected `Member`
- [ ] Extend `/api/reservations/{id}/cancel` for volunteers, with attributable audit events
- [ ] Build the member selection and assisted reservation flow in the Web Client, showing clearly which member is selected
- [ ] Build the assisted list and cancellation flow in the Web Client
- [ ] Add role, attribution, no-account member, conflict and retry tests
- [ ] Run and record timed tests of the assisted reservation task

## Open Questions
- Assumption: member records without sign-in accounts are allowed and can have assisted reservations. This reading of BR-001 needs owner confirmation.
- NFR-013's 1 minute target is stated for reserving by a registered member. Assumption: the same target applies to the assisted task, timed from member selection to confirmation.
- Eligibility, membership status and privacy state rules follow the open decision in US-020. A volunteer override is not specified, so none is built.
- Assumption: no consent record or cancellation reason is required from the volunteer.
- Whether assisted reservations count towards the 40% reservation share is open.
- Assumption: help is recorded through creator and creator role. No separate "assisted" field is added.
