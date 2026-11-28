---
id: US-036
title: Release a blocked tool with a recorded reason
epic: E05
traces_to: [BR-008, NFR-002, NFR-005]
depends_on: [US-001, US-003, US-007, US-019, US-034, US-066]
components: [Safety Module, Availability Engine, Identity Module, Audit Module, Web Client, Localisation Module, /api/tools/{id}/release, /api/tools/{id}/reports, SafetyReport, ToolStatusEvent, ReservationFlag, Tool, UserAccount, AuditEvent, IdempotencyKey]
creates: [/api/tools/{id}/release]
priority: Must
estimate: M
status: Draft
---

# US-036: Release a blocked tool with a recorded reason

**As an** authorised volunteer, **I want** to release a blocked tool with a recorded reason, **so that** it returns to lending only by an accountable decision.

## Acceptance Criteria
- [ ] Given a blocked tool and a user with `release_blocked_tool`, when they give a reason and a note for every open report, then one transaction under the tool lock marks the reports addressed, clears the block and records the status events, actor, time and audit event.
- [ ] Given a user is a volunteer without the permission, a member or an operator, when they call the release endpoint, then the server refuses and the block stays. An administrator with a verified second factor is allowed.
- [ ] Given the reason is empty, or the resolutions omit, repeat or add a report compared with the open set, when release is submitted, then it is refused and nothing changes.
- [ ] Given a new report is added while a release is being prepared or submitted, when the release is processed after that report commits, then it returns `409`, the tool is not released by that request and the user is shown the new set of open reports.
- [ ] Given a tool is released, when its reservation flags and availability are checked, then the flags stay open until a volunteer resolves them, and open loans, overdue status, conflicts, retirement or incomplete safety text still restrict lending as usual.
- [ ] Given the release fails or times out, when the user sees the result, then release is not reported as successful, and a retry with the same idempotency key creates no duplicate events.

## Technical Notes
- `POST /api/tools/{id}/release` takes `ReleaseCreate` (`reason`, and `resolutions` with `report_id` and `note`) and requires CSRF protection and `Idempotency-Key`.
- The open report set is compared under the `Tool` row lock through the Availability Engine rules. "Every open report" includes open fault reports that did not select a block status.
- `ToolStatusEvent` records `report_addressed` and `released`. `SafetyReport.status` changes to `addressed`, and the original report content is kept.
- `GET /api/tools/{id}/reports` supplies the reports the user must address.
- Release does not certify the tool as safe, and the screen must not suggest that it does.

## Tasks
- [ ] Implement the Safety Module release transaction with the tool lock, open-report comparison, `ToolStatusEvent` and `AuditEvent`.
- [ ] Add `POST /api/tools/{id}/release` with the Identity Module permission and MFA checks, CSRF and `IdempotencyKey`.
- [ ] Build the Web Client release screen showing each open report with its note field, the overall reason and handling of stale report sets, in both languages.
- [ ] Add PostgreSQL race tests for a report against a release, and two releases against each other.
- [ ] Add role-matrix, validation, retry and open-flag tests, including availability after release.

## Open Questions
- Which volunteers may release blocked tools is not settled. The software enforces the explicit permission, and the lending point decides who holds it.
- Assumption: US-001 supplies the way for an administrator to grant `release_blocked_tool`. The PRD does not say which story builds permission changes through `/api/users/{id}/access`. Confirm this before starting, and add the creating story to `depends_on` if it is not US-001.
- It is not settled whether someone who recorded a report may release it. Assumption: no separation-of-duties rule applies.
- A partial release, which addresses some reports while the tool stays blocked, is not specified. Assumption: it is not supported.
- A restore must not release a block automatically. Replay behaviour belongs to the restore and ledger work. It is also not settled whether releases are recorded in the ledger.
