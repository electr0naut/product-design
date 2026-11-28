---
id: US-050
title: Reconcile outage conflicts and confirm disposal of paper sheets
epic: E08
traces_to: [BR-024, BR-012, NFR-006, NFR-010]
depends_on: [US-003, US-022, US-048, US-049]
components: [Continuity, AllocationEngine, WebClient, ApiService, IdentityAccess, PrimaryDatabase, EG-Continuity, "GET /reconciliations", "POST /reconciliations", ReconciliationRecord, BackdatedEvent, ReconciliationException, Allocation, Loan, ReservationIssue, ToolBlock, AuditEvent]
priority: Must
estimate: M
status: Draft
---

# US-050: Reconcile outage conflicts and confirm disposal of paper sheets

**As a** coordinator, **I want** to reconcile conflicts and confirm secure disposal of paper sheets, **so that** the fallback leaves no unresolved records or loose personal data.

## Acceptance Criteria
- [ ] Given an outage with entered events, when the coordinator opens it, then they see its exceptions, `needs_review` events, incident flags and disposal status.
- [ ] Given an open exception, when the coordinator resolves it with a note, then the resolver, time and resolution are saved and audited, while the original event and any incident flag stay visible.
- [ ] Given an exception loan that is still open, when it is resolved, then its allocation becomes enforced only if it passes every normal check. Otherwise it stays non-enforced until the loan is returned, and no new conflicting claim is allowed.
- [ ] Given a blocked tool, when any related exception is resolved or the outage is closed, then no block is cleared or released.
- [ ] Given an outage with an unresolved exception or without confirmed disposal of sheets and old lists, when the coordinator tries to close it, then closure is refused with the reason. When both conditions are met, it closes with an audit record.
- [ ] Given a volunteer or other non-coordinator, or a stale or repeated action, when it is submitted, then it is refused or has no further effect, and existing resolution and disposal evidence is not overwritten.

## Technical Notes
- `GET /reconciliations` and `POST /reconciliations` with `resolve_exception`, `confirm_disposal` and `close_outage` (coordinator).
- `ReconciliationRecord` stores `disposal_confirmed_by`, `disposal_confirmed_at`, `status` and `note`.
- `ReconciliationException` stores `resolved_at`, `resolved_by`, `resolution` and `incident_required`.
- Only `AllocationEngine` changes `Allocation` and `ReservationIssue`. The exclusion constraint and allocation guard still apply when an allocation becomes enforced.
- Affected reservations are worked through the US-022 queue. A resolved exception does not by itself authorise check-out.

## Tasks
- [ ] Add the `GET /reconciliations` view in `Continuity`, with pagination and coordinator-only access tests.
- [ ] Add `resolve_exception` with locking, audit and allocation re-evaluation through `AllocationEngine`.
- [ ] Add `confirm_disposal` and `close_outage` with preconditions, audit and stale and repeat handling.
- [ ] Add the `WebClient` reconciliation view in `es` and `ca`, showing exceptions, incident flags, blocks and disposal status.
- [ ] Add regression tests for contradictory open loans, resolution of a blocked-tool loan, no new conflicting allocation and refused closure.
- [ ] Add the reconciliation, incident review and secure disposal steps to the outage runbook.

## Open Questions
- Assumption: `needs_review` events also prevent closure. The design requires only resolved exceptions and confirmed disposal. `ReconciliationAction` has no way to match or settle such an event, so the design needs one.
- `resolve_exception` accepts only a note. The design does not say how wrong records are changed. Assumption: factual changes use the normal flows or audited corrections (US-041), and resolution alone changes no loan facts.
- When is a resolved open exception rechecked for enforcement if it fails at first? The design says it stays non-enforced until return.
- Where is the incident review recorded, and must it finish before closure? Assumption: it is handled through the manual incident process and the resolution note refers to it. It does not clear the suspension required by the kill criteria.
- What counts as secure disposal, and who may carry it out? The controller must decide. This includes saved files on personal or shared phones.
- A lost sheet must be assessed as a possible data incident. Assumption: disposal is not confirmed for a lost sheet, and the design must say how that outage can then be closed.
- A tool blocked only on paper stays at risk until the block is entered. Assumption: the runbook requires all paper blocks to be entered and checked before disposal.
