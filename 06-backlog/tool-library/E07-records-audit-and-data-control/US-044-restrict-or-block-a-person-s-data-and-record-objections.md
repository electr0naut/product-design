---
id: US-044
title: Restrict or block a person's data and record objections
epic: E07
traces_to: [BR-026, BR-023, NFR-010]
depends_on: [US-002, US-003, US-004, US-005, US-007, US-019, US-022, US-025, US-028, US-033, US-037, US-043]
components: [RecordsDataControl, MemberPrivacy, AllocationEngine, Reminders, ApiService, IdentityAccess, JobRunner, RecoveryLedger, WebClient, Localisation, PrimaryDatabase, GET /data-requests, POST /data-requests, POST /reservations, POST /loans, "POST /loans/{id}/renew", "POST /loans/{id}/return", "GET /blocks/{id}/warnings", Member, Reservation, Loan, WarningTarget, Reminder, DataRequest, Job, AuditEvent]
creates: []
priority: Must
estimate: L
status: Draft
---

# US-044: Restrict or block a person's data and record objections

**As a** coordinator, **I want** to restrict or block a person's data and record objections, **so that** processing follows the controller's decision.

## Acceptance Criteria
- [ ] Given a restriction or objection request with a recorded controller decision, when the coordinator applies a restriction or records the objection, then the `Member` flag or objection time, the request status and evidence, the audit event and a recovery ledger job are saved together.
- [ ] Given a restricted member, when anyone tries to create a new booking for them, or a reminder is due to them, then the server refuses the booking with a specific reason and suppresses the reminder when it rechecks just before sending.
- [ ] Given a restricted member with an open loan or a safety warning, when staff work with it, then the return can still be recorded, and the loan and warning target remain visible to staff.
- [ ] Given a restriction, when the coordinator lifts it with a recorded controller decision, then normal processing resumes, suppressed past reminders are not sent as a backlog and the lift is audited and added to the ledger.
- [ ] Given a missing controller decision, a wrong member for the request or a non-coordinator, when the action is attempted, then no flag changes. The server returns 400, 409 or 403 as appropriate.
- [ ] Given ledger storage is unavailable, when a restriction or objection is saved, then it takes effect locally at once and the ledger job is retried until shipped.

## Technical Notes
- Endpoint: `POST /api/v1/data-requests` with `restrict` and `lift_restriction`. Objections use type `objection` with the recorded controller decision.
- Data: `Member.processing_restricted`, `Member.objection_recorded_at` and `DataRequest`, including `blocked_data` status.
- `MemberPrivacy` changes the member fields. `AllocationEngine` enforces booking refusal under the `Member` lock. `Reminders` rechecks restriction and the objection decision just before sending.
- Ledger actions are `restriction`, `restriction_lifted` and `objection`, with identifiers only, through the US-004 ledger. US-053 replays them.
- Enforcement is on the server. US-037 tests these values with fixtures; this story adds end-to-end tests with real actions.

## Tasks
- [ ] Add `restrict` and `lift_restriction` to `POST /data-requests` in `ApiService`, `RecordsDataControl` and `MemberPrivacy`, with `AuditEvent`.
- [ ] Add objection recording and the controller's processing decision in `RecordsDataControl` and `MemberPrivacy`.
- [ ] Enforce the booking refusal in `AllocationEngine` for `POST /reservations` and any other confirmed new-claim path, with concurrency tests.
- [ ] Apply reminder suppression in `Reminders` and `JobRunner`, including objection decisions and no backlog after a lift.
- [ ] Ship restriction, lift and objection entries through `RecoveryLedger` and `JobRunner`, with failure tests.
- [ ] Add restriction, lift and objection controls in `WebClient`, show staff the refusal reason and add `Localisation` keys.
- [ ] Add tests for `GET /data-requests`, role refusal, returns and warning visibility for restricted members.

## Open Questions
- The effect of restriction is a design choice pending the controller's decision (needed before Gate B or C). Assumption: it suppresses reminders and blocks new bookings.
- Whether "new bookings" includes walk-in check-out, collection of an existing reservation and renewal is not settled. Assumption: all create or widen a claim and are refused. Confirm before build.
- What happens to a restricted member's existing future reservations is not settled, and the design has no issue kind for it. Assumption: they are kept, and the coordinator reviews them manually.
- An objection has no single defined effect. Assumption: recording it changes nothing by itself. Reminders are suppressed only if the controller's decision says so, and how that decision is stored in a form the send check can read needs a design choice.
- "Blocking" before deletion is not defined separately from restriction, including who may still see blocked data and for how long. It needs legal review. Assumption: it uses the restriction flag plus `blocked_data` status, and hides no records from staff beyond that.
- With reminders suppressed, whether manual follow-up on a restricted member's loan is allowed is a controller decision.
