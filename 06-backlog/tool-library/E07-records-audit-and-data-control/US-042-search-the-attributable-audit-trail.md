---
id: US-042
title: Search the attributable audit trail
epic: E07
traces_to: [BR-023, NFR-002, NFR-012]
depends_on: [US-001, US-002, US-003]
components: [WebClient, ApiService, IdentityAccess, RecordsDataControl, PrimaryDatabase, Telemetry, "GET /audit-events", AuditEvent, Account]
priority: Must
estimate: L
status: Draft
---

# US-042: Search the attributable audit trail

**As a** coordinator, **I want** to search an attributable, timestamped audit trail, **so that** I can see who did what and when.

## Acceptance Criteria
- [ ] Given a state change that uses the audit service, when it commits, then an `AuditEvent` with actor, actor kind, action, record type and reference, UTC time and minimal detail commits in the same transaction. If either write fails, neither is saved.
- [ ] Given audit events, when a coordinator who has passed MFA filters by actor, record, action or time range, then matching events are returned in cursor-paged results, with times shown in the lending point's time zone.
- [ ] Given a volunteer, a member or a vendor support account without an active grant, when they request the audit trail, then the server returns no events.
- [ ] Given the application database role, when it tries to update or delete an audit event, then the database rejects it. Only the retention role can pass the update and delete trigger, and the application offers no way to edit or delete events.
- [ ] Given an event detail containing a key that is not allow-listed, or a failing audit search or write, when it is processed, then the disallowed detail is rejected, and error reports and logs contain no names, contact data, free text, tokens or query strings.

## Technical Notes
- `RecordsDataControl` provides the shared audit writer used by other modules and `GET /audit-events`, with `actor_id`, `record_id`, `action`, `since`, `until`, `cursor` and `limit`.
- `AuditEvent.actor_id` has no foreign key. `actor_kind` is `account`, `system`, `operator` or `provider`.
- Migrations grant the application role only INSERT and SELECT, and add a trigger that rejects UPDATE and DELETE for every role except the retention role. The runtime role cannot alter schema or disable triggers.
- Indexes: `ix_audit_record` and `ix_audit_time`.
- Coverage required by the PRD: loans, fault reports, status changes and releases, corrections, permissions, exports and deletions. Each story that makes these changes emits its own events.
- The audit trail is not tamper-proof against a database administrator.
- `Telemetry` scrubs data before it leaves the host. Alerts and monitoring are delivered in US-054.

## Tasks
- [ ] Add the `AuditEvent` model, indexes, restricted grants and append-only trigger, with direct database write tests.
- [ ] Add the transactional audit writer in `RecordsDataControl`, with an action catalogue, allow-listed detail keys and rollback tests.
- [ ] Add `GET /audit-events` with filters, pagination, coordinator-only access and role-matrix tests. Verify indexed queries with 100,000 events.
- [ ] Add scrubbing of audit request and error data in `ApiService` logging and `Telemetry`, with tests.
- [ ] Build the audit search screen in `WebClient` with `es` and `ca` keys.
- [ ] Add a coverage checklist and test pattern that maps each audited action to its owning story, and check the events already emitted by completed stories.

## Open Questions
- Assumption: the shared `AuditEvent` table and writer are delivered here, early in the build. Stories in other epics that write audit events need them first, so their `depends_on` should include US-042. If an earlier story already builds the writer, this estimate can fall. US-001 to US-003 must then not depend on US-042, and their events are added in this story.
- Assumption: if the combined writer and search work exceeds 3 days, split it into (a) the table and writer and (b) search, screen and coverage checks.
- Assumption: sign-in attempts belong in security logs, not this trail. Data views are not audited except for access under a support grant.
- Assumption: the audit retention period, the holder of the retention role and any off-host audit copy are not settled. The controller must approve retention before Gate B.
- Assumption: the screen shows a staff account's sign-in identifier or linked name, resolved at read time and not copied into the event. After erasure, only the opaque ID is shown.
