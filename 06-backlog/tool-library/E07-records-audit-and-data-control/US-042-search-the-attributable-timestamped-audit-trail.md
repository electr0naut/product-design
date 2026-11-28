---
id: US-042
title: Search the attributable, timestamped audit trail
epic: E07
traces_to: [BR-023, NFR-002, NFR-012]
depends_on: [US-002, US-003, US-004, US-007, US-023, US-025, US-028, US-032, US-034, US-039]
components: [RecordsDataControl, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /audit-events, LendingPoint, Account, AuditEvent]
creates: [GET /audit-events]
priority: Must
estimate: M
status: Draft
---

# US-042: Search the attributable, timestamped audit trail

**As a** coordinator, **I want** to search an attributable, timestamped audit trail, **so that** I can see who did what and when.

## Acceptance Criteria
- [ ] Given audit events, when a coordinator who has passed MFA filters by actor, record, action or time range, then matching events are returned in a stable, paginated time order. Each shows the actor reference and kind, action, record reference, time and allow-listed detail.
- [ ] Given the loan, renewal, return, safety report, block, release and permission actions built by the prerequisite stories, when each is performed, then the search finds an event attributed to the correct actor.
- [ ] Given a volunteer, member or signed-out caller, when they search, then the server returns 403 for a signed-in caller or 401 otherwise, and no events.
- [ ] Given the application database role or any ordinary user, when an update or delete of an audit event is attempted, then it is rejected and the event is unchanged.
- [ ] Given an invalid filter or cursor, when a search is sent, then the server returns 400. A valid search with no matches returns an empty page.
- [ ] Given searches and errors, when logs and error reports are inspected, then they contain no names, contact values, free text, query strings or tokens.

## Technical Notes
- Endpoint: `GET /api/v1/audit-events` with `actor_id`, `record_id`, `action`, `since`, `until`, `cursor` and `limit`.
- US-003 creates `AuditEvent`, its append-only grants and its trigger. This story only searches it and verifies those protections.
- Use `ix_audit_record`, `ix_audit_time` and the `actor_id` index. Check query plans with the design's 100,000-event test data.
- Show times in the lending point's time zone; they are stored in UTC.
- The trail is not tamper-proof against a database administrator. The screen and guides must not claim that it is.
- Stories that add corrections, exports, data-rights actions and deletions write and test their own events.

## Tasks
- [ ] Add the filtered, cursor-paginated `AuditEvent` query in `RecordsDataControl`, with query-plan checks and any index migration in `PrimaryDatabase`.
- [ ] Add `GET /audit-events` in `ApiService` with coordinator policy through `IdentityAccess`, validation and `Cache-Control: no-store`.
- [ ] Build the audit search screen in `WebClient` with filters, local times and `Localisation` keys.
- [ ] Add coverage tests for existing `AuditEvent` writers and append-only tests in `PrimaryDatabase`, fixing any missing writes.
- [ ] Add role-matrix tests and log and error scrubbing tests for `GET /audit-events` in `ApiService`.

## Open Questions
- How actors are made readable is not settled. Assumption: the screen resolves `actor_id` to the current account or member identifier when it is read, and stores no name in `AuditEvent`. System, operator and provider actors show their kind. After erasure, only the reference remains.
- Audit retention comes from the controller and must be set before Gate B. US-045 covers applying it.
- Whether audit searches are themselves audited is not settled. Assumption: coordinator searches are not.
- Whether sign-in and security events appear in this trail or only in security logs is not settled. Assumption: the search shows whatever is written to `AuditEvent`.
- Exporting audit search results is not specified and is not built.
