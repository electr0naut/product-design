---
id: US-021
title: View and cancel my upcoming reservations
epic: E03
traces_to: [BR-005, NFR-002]
depends_on: [US-002, US-019, US-020]
components: [Reservation Module, Availability Engine, Web Client, API Application, Audit Module, /api/reservations, /api/reservations/{id}/cancel, Reservation, Allocation, IdempotencyKey, AuditEvent]
creates: [/api/reservations/{id}/cancel]
priority: Must
estimate: M
status: Draft
---

# US-021: View and cancel my upcoming reservations

**As a** member, **I want** to see my upcoming reservations and cancel one, **so that** the tool is freed when my plans change.

## Acceptance Criteria
- [ ] Given a signed-in member, when they open their reservations, then they see only their own upcoming ones, with tool, collection date and due date
- [ ] Given an active reservation of their own, when the member confirms cancellation, then in one transaction it is marked cancelled with the time, its allocation is released and an audit event is written
- [ ] Given a cancellation has committed, when availability is read, then that reservation no longer holds any date, although other blocks or allocations still apply
- [ ] Given another member's reservation ID or `member_id`, when a member tries to list or cancel it, then the server refuses, changes nothing and returns none of that person's data
- [ ] Given a reservation that is already collected or closed as missed, when cancellation is requested, then it is refused and the record does not change
- [ ] Given a lost response or failed save, when the member retries with the same idempotency key, then the cancellation happens at most once and success is shown only once it is confirmed

## Technical Notes
- `GET /api/reservations` is limited to the member's own records. `POST /api/reservations/{id}/cancel` needs `X-CSRF-Token` and `Idempotency-Key`.
- The Availability Engine locks the tool and marks the allocation `released`.
- `Reservation` records are kept: `status` becomes `cancelled` and `cancelled_at` is set.

## Tasks
- [ ] Add the own upcoming reservations query and response schema to `GET /api/reservations`, with pagination
- [ ] Add cancellation in the Reservation Module, releasing the allocation through the Availability Engine and writing an `AuditEvent`
- [ ] Add `POST /api/reservations/{id}/cancel` with ownership checks, CSRF and idempotency
- [ ] Build the reservations list and cancellation confirmation in the Web Client, with empty, error and unconfirmed states
- [ ] Add tests for ownership, status transitions, retries and released availability

## Open Questions
- Assumption: "upcoming" means active reservations that are not cancelled, collected or closed as missed. An active reservation past its collection date stays listed until it is resolved. Past history belongs to US-057.
- No cancellation deadline is set. Assumption: any active reservation can be cancelled.
- Assumption: cancelling a flagged reservation also resolves its open flags, recording cancellation as the resolution and the canceller as resolver. The PRD only says flags are not cleared automatically when a block or overdue state clears. Confirm this.
- Assumption: a new cancel request (with a new key) for an already cancelled reservation changes nothing and reports that it is cancelled.
- Cancelling pending collection reminders is covered by US-024.
