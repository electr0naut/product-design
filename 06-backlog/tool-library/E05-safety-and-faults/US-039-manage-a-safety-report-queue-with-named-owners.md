---
id: US-039
title: Manage a safety report queue with named owners
epic: E05
traces_to: [BR-017, NFR-005]
depends_on: [US-001, US-007, US-034, US-036, US-066]
components: [Safety Module, Identity Module, Audit Module, Web Client, Localisation Module, /api/safety-reports, SafetyReport, ToolStatusEvent, Tool, UserAccount, AuditEvent]
creates: [/api/safety-reports]
priority: Should
estimate: M
status: Draft
---

# US-039: Manage a safety report queue with named owners

**As a** volunteer, **I want** safety reports in a visible queue with a named responsible person, **so that** no report is left unowned.

## Acceptance Criteria
- [ ] Given there are open safety reports, when a volunteer opens the queue, then each shows the tool, channel, time reported, block status and responsible person's name. Unassigned reports are clearly labelled in text and listed first.
- [ ] Given an open report, when a volunteer assigns or reassigns it to an eligible person, then the named responsible person is updated, and an `assigned` status event and audit event record who made the change and when.
- [ ] Given the chosen assignee is a member, an operator or a removed account, when assignment is submitted, then it is refused and the current assignment stays.
- [ ] Given the responsible person's access has been removed, when the queue is viewed, then the report is shown as needing a new owner and is not treated as owned.
- [ ] Given two users change the same assignment from the same earlier state, when the second change arrives, then it is refused as stale and the queue is refreshed, with nothing silently overwritten.
- [ ] Given a report is addressed through an authorised release, when the open queue is viewed, then it no longer appears but its history is kept. Assigning it never releases the tool, and members are refused access to the queue.

## Technical Notes
- `GET` and `PATCH /api/safety-reports`. `SafetyReport.responsible_account_id` holds the current owner.
- `ToolStatusEvent` records `assigned`, so earlier assignments are kept.
- The queue includes reports entered by volunteers and, once US-037 and US-038 ship, by members.
- The technical design leaves the `PATCH` body as a generic object. Its typed contract must be finished before the story is built, including report ID, assignee and a concurrency check.

## Tasks
- [ ] Define the typed `PATCH /api/safety-reports` contract, including stale-write detection, and update the OpenAPI specification. Add any required `SafetyReport` migration.
- [ ] Add `GET /api/safety-reports` with role checks, cursor pagination and unassigned-first ordering in the Safety Module.
- [ ] Implement assignment through `PATCH` with assignee checks in the Identity Module, `ToolStatusEvent` and `AuditEvent`.
- [ ] Build the Web Client queue and assignment controls, with text labels for reports needing an owner, in both languages.
- [ ] Add tests for role access, invalid and removed assignees, concurrent changes, history and addressed reports.

## Open Questions
- It is not settled whether a report gets an owner automatically or who the default is. Assumption: new reports are unassigned until someone assigns them. This makes gaps visible but does not guarantee an owner, so the lending point needs a rule for checking the queue.
- Eligible assignees are not defined. Assumption: active volunteers and administrators. Ownership does not grant `release_blocked_tool`.
- It is not settled whether fault reports belong in this queue. Assumption: it lists only open `kind=safety` reports. Member fault reports then need another documented way to be reviewed.
- It is not settled whether a report can be addressed without releasing the tool. Assumption: it cannot; reports are addressed only through US-036.
- `SafetyReport` has no `version` field in the design. The concurrency check could compare the expected current assignee or add a version column. This needs a design decision.
- No assignment notification or response-time target is specified. Assumption: neither is included.
- This story is Should and unfunded. Promotion needs an estimate.
