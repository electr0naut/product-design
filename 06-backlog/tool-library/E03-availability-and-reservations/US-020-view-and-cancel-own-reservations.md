---
id: US-020
title: View and cancel own reservations
epic: E03
traces_to: [BR-010, BR-009]
depends_on: [US-002, US-003, US-005, US-007, US-008, US-017, US-018, US-019]
components: [AllocationEngine, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /reservations, "PATCH /reservations/{id}", "GET /operations/{key}", Account, Member, Tool, Reservation, ReservationIssue, Allocation, IdempotencyRecord, AuditEvent]
creates: [GET /reservations, "PATCH /reservations/{id}"]
priority: Must
estimate: M
status: Draft
---

# US-020: View and cancel own reservations

**As a** member, **I want** to view and cancel my reservations, **so that** unneeded tools become available to others.

## Acceptance Criteria
- [ ] Given a signed-in member with reservations, when they open the list, then they see only their own, with tool, dates, status and any open issue. No other person's identity is shown, and longer lists are paged.
- [ ] Given an active reservation, when the member confirms cancellation, then its status becomes `cancelled`, its allocation is released, any open issues are closed and an audit event is saved together. The dates become available unless another allocation, block, overdue loan or retirement still applies.
- [ ] Given an active reservation on a blocked or retired tool, or one affected by an overdue loan, when the member cancels it, then cancellation succeeds.
- [ ] Given another member's reservation ID, when a member tries to cancel it, then the server returns 404 and nothing changes. A member's request to change, keep or mark a reservation missed is refused with 403.
- [ ] Given a reservation that has been collected, cancelled or marked missed, or a stale `version`, when a new cancellation is attempted, then the server returns 409, nothing changes and the current status is shown. This includes a check-out that was saved first.
- [ ] Given a lost response to a cancellation, when the same request is retried with the same idempotency key, then the original result is returned without a second change.

## Technical Notes
- Endpoints: `GET /api/v1/reservations` and `PATCH /api/v1/reservations/{id}` with `action: cancel` and `version`. `GET /operations/{key}` checks an unknown result.
- `AllocationEngine` locks `Member`, then `Tool`, sets `Allocation.live = false` and updates `Reservation` and `ReservationIssue`. Releasing a claim always passes the guard. Rows are not deleted.
- Queries enforce ownership. A volunteer or coordinator booking for themselves uses their own member record.

## Tasks
- [ ] Add `GET /reservations` in `ApiService` and `AllocationEngine`, with member ownership, paging, issues and identity-leak tests.
- [ ] Add the cancel operation in `AllocationEngine` and `PATCH /reservations/{id}`, with versioning, `IdempotencyRecord` and `AuditEvent`.
- [ ] Build the reservation list and cancel confirmation in `WebClient`, with result states and `Localisation` keys.
- [ ] Add PostgreSQL tests for `AllocationEngine` covering release and rebooking, collected-first fixtures, repeated keys and cancellation on blocked, retired or overdue tools.

## Open Questions
- Assumption: there is no cancellation deadline, and an active reservation can be cancelled until it is collected, including after its start date.
- Assumption: a member whose eligibility was withdrawn or whose processing is restricted can still view and cancel, because cancelling only releases a claim. The PRD role table says "if eligible", so the controller should confirm.
- Assumption: closed issues are recorded with resolution `cancelled`.
- How much past reservation history the list shows is not specified. Assumption: all retained own reservations are listed.
- The real race between cancellation and check-out must be tested in US-023, which creates the check-out path.
