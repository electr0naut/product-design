---
id: US-020
title: Reserve an available tool from a phone
epic: E03
traces_to: [BR-005, BR-006, NFR-013]
depends_on: [US-001, US-002, US-005, US-007, US-016, US-018, US-019]
components: [Reservation Module, Availability Engine, Web Client, API Application, Audit Module, /api/reservations, /api/lending-rules, /api/tools/{id}/availability, Reservation, Allocation, LendingRules, Member, IdempotencyKey, AuditEvent]
creates: [/api/reservations]
priority: Must
estimate: L
status: Draft
---

# US-020: Reserve an available tool from a phone

**As a** member, **I want** to reserve an available tool from my phone, **so that** it is held for my collection date.

## Acceptance Criteria
- [ ] Given lending rules are set and the tool is available, when a member chooses a collection date, then the product shows the resulting period from collection date to due date before asking them to confirm
- [ ] Given the member confirms, when the save commits, then the reservation and its allocation are stored with the member, creator, creator role and applied rules version, with an audit event, and only then is success shown
- [ ] Given another request takes the period first, when the member confirms, then they are told the tool is no longer available for it, availability is refreshed and no reservation is created
- [ ] Given a timeout or lost response, when the request is retried with the same idempotency key, then only one reservation exists and the stored result is returned. The same key with a different request gets `409`, and the screen never shows success without confirmation
- [ ] Given lending rules are not set, or the tool is retired, blocked or lacking complete safety text, when a member tries to reserve, then the server refuses and nothing is saved
- [ ] Given a registered, signed-in member, when timed tests of the reservation task are run on a phone, then the median time is under 1 minute

## Technical Notes
- `POST /api/reservations` takes `tool_id` and `collection_date` and needs `X-CSRF-Token` and `Idempotency-Key`. For members, the server forces `member_id` to their own record.
- The idempotency key is claimed in the same transaction as the reservation, allocation and audit event.
- The Reservation Module creates the allocation only through the Availability Engine. A later rule change does not alter an existing reservation.
- Member responses contain no other person's identity or record IDs.

## Tasks
- [ ] Add reservation creation in the Reservation Module, calculating the period from the current `LendingRules` and calling the Availability Engine
- [ ] Add `POST /api/reservations` with own-member enforcement, CSRF, idempotency through `IdempotencyKey` and an `AuditEvent`
- [ ] Provide the period preview in the Web Client from `/api/lending-rules` and the chosen date, with the server's result as authoritative
- [ ] Build the phone-first date choice, confirmation and success screens, including the disabled state when rules are not set
- [ ] Handle conflict, validation and unconfirmed outcomes, refreshing availability and retrying with the same key
- [ ] Add integration tests for concurrency, retries, rule changes, refusal states and access control, and check the 3 s save target (NFR-001)
- [ ] Run and record timed phone tests for the reservation task

## Open Questions
- Assumption: the due date is the collection date plus `loan_period_days`. Whether the collection day counts as day one is undefined.
- Limits on how far ahead a member may reserve, same-day reservations, past dates and the number of active reservations per member are not set. Assumption: past dates are refused, and no other limit is added.
- The PRD says only eligible adults can borrow and flags reservations when eligibility is lost, but does not say whether creating a reservation checks eligibility, membership status or privacy state. Assumption, to confirm before build: an ineligible member cannot reserve. Treatment of inactive, restricted and blocked members is unsettled.
- Assumption: a member who has an overdue loan of another tool is not restricted.
- Assumption: US-001 creates `IdempotencyKey` and the shared retry handling. If no earlier story does, this story is the first in this epic that needs it, and ownership must be reassigned.
- The PRD's 40% reservation share depends on `created_by_role`. Whether assisted reservations count is open.
