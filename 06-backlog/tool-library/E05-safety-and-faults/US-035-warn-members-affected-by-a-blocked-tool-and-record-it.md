---
id: US-035
title: Warn members affected by a blocked tool and record it
epic: E05
traces_to: [BR-008, NFR-005]
depends_on: [US-001, US-005, US-020, US-023, US-034, US-066]
components: [Reservation Module, Audit Module, Web Client, Localisation Module, /api/reservations/{id}/warnings, /api/reservations/flags, WarningRecord, ReservationFlag, Reservation, Member, AuditEvent, IdempotencyKey]
creates: [/api/reservations/{id}/warnings, WarningRecord]
priority: Must
estimate: M
status: Draft
---

# US-035: Warn members affected by a blocked tool and record it

**As a** volunteer, **I want** to warn members whose reservations are affected by a blocked tool and record that I did, **so that** each warning is followed through.

## Acceptance Criteria
- [ ] Given a blocked tool has affected reservations, when a volunteer opens its flags, then each one shows the member, the reservation dates and whether a warning has been recorded. Unwarned ones are clearly identified.
- [ ] Given an affected member has no email address, when the list is shown, then they are identified for manual contact and stay on the list with their permitted contact details, or with a clear note that none are recorded.
- [ ] Given a volunteer has warned a member outside the product's automated reminders, when they record the method and time, then a `WarningRecord` is saved with the warning time, the recorder and the recording time, an audit event is written, and no message is sent by the product.
- [ ] Given a warning has been recorded, when the flag is viewed again, then the warning is shown but the flag stays open and the reservation is not cancelled.
- [ ] Given the flag does not belong to the reservation in the request, or the user is a member, when a warning is submitted, then it is refused and nothing is saved.
- [ ] Given a save fails or times out, when the volunteer retries with the same idempotency key, then at most one warning is created, and success is shown only after the server confirms it.

## Technical Notes
- `POST /api/reservations/{id}/warnings` takes `WarningCreate`: `flag_id`, `method` (`phone`, `in_person`, `message`, `email_manual` or `other`) and `warned_at`.
- The list uses `GET /api/reservations/flags` and `ReservationFlag` records with reason `blocked`.
- The application database role cannot update or delete `WarningRecord`.
- Member contact details follow the shared privacy-state query rules.
- A warning does not resolve a flag. Resolution is handled through the flagged-reservation work in US-023.

## Tasks
- [ ] Add the `WarningRecord` migration with insert-only grants for the application role.
- [ ] Add `POST /api/reservations/{id}/warnings` in the Reservation Module with flag ownership and role checks, CSRF, `IdempotencyKey` and `AuditEvent`.
- [ ] Extend `GET /api/reservations/flags` to return warning state and role-permitted `Member` contact details for blocked flags.
- [ ] Build the Web Client warning list and recording form, including the no-email indicator, in both languages.
- [ ] Add tests for role access, privacy states, mismatched flags, retries, immutability and flags staying open.

## Open Questions
- Assumption: US-023 creates `/api/reservations/flags`, and this story extends it. US-023 must not depend on this story. If it does not create the endpoint, reassign it in `creates`.
- It is not settled how a restricted or blocked member can be contacted for a safety warning. This needs the controller's decision. Until then, the shared privacy rules apply, and the volunteer must be told that a contact is withheld so the case is not silently omitted.
- It is not settled whether an unsuccessful contact attempt should be recorded. Assumption: only completed warnings are recorded, so the member stays marked as unwarned.
- It is not settled whether warnings are needed again if a tool is released and later blocked while the same flag is still open. Assumption: earlier warnings stay visible with their times, and the volunteer decides whether to warn again. The screen must not present an earlier warning as covering the new block.
- The current borrower of a blocked tool has no reservation flag to record a warning against (see US-034). This needs a product and design decision.
