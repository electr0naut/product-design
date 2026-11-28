---
id: US-020
title: View and cancel own reservations
epic: E03
traces_to: [BR-010, BR-009]
depends_on: [US-019]
components: [WebClient, ApiService, AllocationEngine, IdentityAccess, EG-Reservations, GET /reservations, "PATCH /reservations/{id}", "GET /operations/{key}", Reservation, ReservationIssue, Allocation, AuditEvent, IdempotencyRecord]
priority: Must
estimate: M
status: Draft
---

# US-020: View and cancel own reservations

**As a** member, **I want** to view and cancel my reservations, **so that** unneeded tools become available to others.

## Acceptance Criteria
- [ ] Given a signed-in member with reservations, when they open their reservations, then they see only their own, with tool, dates, status and any open issue. Issue text identifies no one else.
- [ ] Given a member has an active reservation, when they confirm cancellation, then in one transaction its status becomes cancelled, its allocation is set to `live = false` and an audit event is recorded. The dates stop being held by this reservation, although a block, overdue loan or other claim can still make the tool unavailable.
- [ ] Given the member's reservation is for a tool that is blocked, retired or overdue from another loan, when they cancel it, then the cancellation succeeds because it only releases a claim.
- [ ] Given a reservation belongs to another member, when the member requests its change, then the API returns 404 and nothing changes. Any member action other than cancel is refused.
- [ ] Given a reservation has been collected, or has changed since the member loaded it, when they try to cancel with the old state, then the API returns 409, the loan and its allocation stay intact, and the screen shows the current status.
- [ ] Given the cancellation response is lost, when the client checks the operation or retries with the same key, then the reservation is cancelled once and the original result is returned. Until then, the screen shows the result as unknown.

## Technical Notes
- `GET /reservations` is limited to the member's own records and is paginated.
- `PATCH /reservations/{id}` uses `ReservationPatch` with `action: cancel` and `version`.
- `AllocationEngine` locks `Member` then `Tool`. A cancelled allocation is not deleted.
- Reuses the idempotency handling and result states from US-019.

## Tasks
- [ ] Add the ownership-filtered reservation list to `ApiService`, including open `ReservationIssue` kinds in a member-safe response. Add the `ReservationIssue` migration from the design.
- [ ] Implement cancellation in `AllocationEngine`, with locking, version check, allocation release and audit.
- [ ] Expose the member cancel action on `PATCH /reservations/{id}` in `ApiService`, with ownership, CSRF and idempotency checks.
- [ ] Build the reservation list and cancel confirmation in `WebClient`.
- [ ] Add tests for ownership, collected and stale reservations, blocked or overdue tools, repeated requests and concurrent cancel and allocation changes.

## Open Questions
- Assumption: a member may cancel any active, uncollected reservation at any time, including after its start date. No cancellation deadline or penalty is specified.
- Assumption: cancelling closes the reservation's open issues, recording cancellation as the resolution. Existing warning targets for safety blocks are kept.
- The real race between cancellation and check-out can only be tested end to end after US-023 exists. Assumption: this story uses a collected-state fixture, and US-023 or release testing covers the race.
- Assumption: the list shows both current and past reservations. The order and how long past ones stay visible are not settled.
