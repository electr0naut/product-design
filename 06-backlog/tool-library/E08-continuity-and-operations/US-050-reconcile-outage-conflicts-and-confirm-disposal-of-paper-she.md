---
id: US-050
title: Reconcile outage conflicts and confirm disposal of paper sheets
epic: E08
traces_to: [BR-024, BR-012, NFR-006, NFR-010]
depends_on: [US-002, US-003, US-007, US-017, US-018, US-022, US-025, US-032, US-048, US-049]
components: [Continuity, AllocationEngine, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /reconciliations, POST /reconciliations, GET /reservation-issues, "POST /loans/{id}/return", ReconciliationRecord, BackdatedEvent, ReconciliationException, Allocation, Loan, ReservationIssue, ToolBlock, AuditEvent]
creates: [GET /reconciliations]
priority: Must
estimate: L
status: Draft
---

# US-050: Reconcile outage conflicts and confirm disposal of paper sheets

**As a** coordinator, **I want** to reconcile conflicts and confirm secure disposal of paper sheets, **so that** the fallback leaves no unresolved records or loose personal data.

## Acceptance Criteria
- [ ] Given an outage with entered events, when a coordinator opens it, then they see each exception with its kind, tool, linked loan, paper reference, incident flag and resolution state, plus any events still marked `needs_review`.
- [ ] Given an open exception, when the coordinator resolves it with a note, then the resolution, actor and time are saved and audited. The original event and exception remain visible, and no tool block is released or changed.
- [ ] Given a resolved exception whose loan is still open, when `AllocationEngine` re-evaluates it, then its allocation becomes enforced only if it passes every normal check. Otherwise it stays non-enforced until the loan is returned, and new overlapping claims are still refused.
- [ ] Given all exceptions are resolved, when the coordinator confirms disposal of the paper sheets and old fallback lists and closes the outage, then who confirmed it and when are saved and the outage is marked closed.
- [ ] Given an unresolved exception or `needs_review` event, or no disposal confirmation, when the coordinator tries to close the outage, then closure is refused with the specific reason and the outage stays open.
- [ ] Given a volunteer, member or vendor support user, when they try to view or change reconciliations, then the request is refused.

## Technical Notes
- This story introduces `GET /reconciliations` (C) with cursor pagination. It adds the `resolve_exception`, `confirm_disposal` and `close_outage` actions to `POST /reconciliations` (created in US-049).
- It uses `ReconciliationRecord` (`status`, `disposal_confirmed_by`, `disposal_confirmed_at`), `BackdatedEvent` and `ReconciliationException`. Stale updates return 409 using `version`.
- `AllocationEngine` alone changes `Allocation` and `ReservationIssue`. An open exception loan is closed through `POST /loans/{id}/return`.
- Affected reservations are followed up through the queue from US-022 (`GET /reservation-issues`).
- Blocks stay in `ToolBlock` and are released only through the release flow, never by reconciliation.

## Tasks
- [ ] Add `GET /reconciliations` in `Continuity`, with coordinator-only access, pagination and role matrix tests.
- [ ] Add the `resolve_exception` action to `POST /reconciliations`, with version checks and `AuditEvent` records.
- [ ] Add allocation re-evaluation in `AllocationEngine`, with tests that blocks stay in place, contradictory open loans stay non-enforced and the exclusion constraint holds.
- [ ] Add the `confirm_disposal` and `close_outage` actions with their closure guards.
- [ ] Build the localised reconciliation screen in `WebClient`, with incident flags, links to the affected reservation queue and clear refusal reasons.
- [ ] Add an end-to-end test from paper entry through resolution, return, disposal confirmation and closure.

## Open Questions
- The PRD does not define what counts as resolving each exception kind. Assumption: the coordinator records a free-text resolution after any needed fix, and that note should avoid unnecessary personal data.
- The design does not say whether resolving an `incident_required` exception also needs evidence of the incident review. Assumption: the review follows the runbook outside the system and its outcome is noted in the resolution. The pilot rule that blocked-tool lending suspends the affected activity is also handled by the runbook, not enforced by software.
- The disposal method for paper sheets and saved or printed lists, and the handling of a lost sheet as a possible data incident, must come from the controller and runbook. Assumption: the system records only the confirmation and a note.
- Assumption: a `needs_review` event is cleared by resolving its exception (see US-049). The design does not define another action.
- An open exception loan may remain for a long time after its exception is resolved. Assumption: this does not stop the outage from closing, because the loan stays visible and the overlap guard still applies.
- Date or identity corrections beyond these actions belong to the audited correction flow (US-041). The pilot site and Engineering Lead should confirm that closure does not depend on it.
