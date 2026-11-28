---
id: US-041
title: Resolve disputes with auditable corrections
epic: E07
traces_to: [BR-019, BR-023]
depends_on: [US-002, US-003, US-007, US-019, US-023, US-025, US-026, US-028, US-032, US-039, US-040]
components: [RecordsDataControl, Lending, AllocationEngine, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /disputes, "POST /disputes/{id}/resolution", POST /corrections, "GET /members/{id}/history", "GET /tools/{id}/history", "GET /operations/{key}", Tool, Member, Reservation, ReservationIssue, Allocation, Loan, LoanRenewal, ConditionRecord, Acknowledgement, ToolBlock, Dispute, Correction, IdempotencyRecord, AuditEvent]
creates: ["POST /disputes/{id}/resolution", POST /corrections, Correction]
priority: Must
estimate: XL
status: Draft
---

# US-041: Resolve disputes with auditable corrections

**As a** coordinator, **I want** to resolve disputes with auditable corrections, **so that** records can be fixed without hiding what changed.

## Acceptance Criteria
- [ ] Given an open dispute, when a coordinator upholds the record with a reason, then the dispute is closed with decision, reason, decider and time, the record is unchanged and an audit event is saved. The member can see that it was upheld.
- [ ] Given an open dispute, or an error found without one, when a coordinator corrects an allow-listed field with a reason, then the record change, a `Correction` (old value, new value, actor, time and reason), the audit event and any dispute closure are saved in one transaction.
- [ ] Given a field outside the allow-list, a missing reason, a stale record version or an already resolved dispute, when a correction or resolution is sent, then nothing changes. The response is 400 for invalid input and 409 for a version or state conflict.
- [ ] Given a date correction that would break allocation rules, such as overlapping another claim, when it is saved, then `AllocationEngine` refuses it with a specific reason and neither the record nor the allocation changes.
- [ ] Given any correction, when it is saved, then no safety block is released or removed.
- [ ] Given a volunteer or member session, or a repeat of a correction with the same idempotency key, when the request is sent, then the former gets 403 and the latter returns the original result without a second `Correction`.

## Technical Notes
- Endpoints: `GET /api/v1/disputes`, `POST /api/v1/disputes/{id}/resolution` (`DisputeResolve`) and `POST /api/v1/corrections` (`CorrectionCreate`, with `Idempotency-Key`).
- `RecordsDataControl` holds a server allow-list per record type and calls the owning service. `Lending` changes `Loan`, `ConditionRecord` and `Acknowledgement`. Only `AllocationEngine` writes `Allocation` and `ReservationIssue`.
- Lock `Member`, then `Tool`. Reopening or widening a claim must pass `guard_allocation`.
- `Correction.old_value` and `new_value` may hold personal data, so US-045 must be able to scrub them. `AuditEvent` holds references and allow-listed keys only.
- Ordinary users have no way to edit or delete a `Correction`.

## Tasks
- [ ] Add the `Correction` migration and restricted grants in `PrimaryDatabase`.
- [ ] Add the `RecordsDataControl` correction operation with per-record allow-lists, version checks, `Correction` and `AuditEvent`.
- [ ] Add `Lending` correction operations for non-date fields on `Loan`, `ConditionRecord` and `Acknowledgement`.
- [ ] Add date corrections through `Lending` and `AllocationEngine`, with locks, guard checks and `ReservationIssue` effects.
- [ ] Add `POST /corrections` in `ApiService` with coordinator policy, `IdempotencyRecord` handling and error codes.
- [ ] Add `POST /disputes/{id}/resolution` in `ApiService` and `RecordsDataControl` for upheld and corrected decisions.
- [ ] Build the dispute queue, resolution and correction screens in `WebClient`, showing earlier values in history to coordinators, with `Localisation` keys.
- [ ] Add PostgreSQL tests for `AllocationEngine` and `RecordsDataControl`: atomic rollback, overlaps, unchanged blocks, roles, stale versions and retries.

## Open Questions
- This is XL. Proposed split: (1) `Correction`, non-date corrections, dispute resolution and screens; (2) date and loan-state corrections through `AllocationEngine`. Add the new ID to the PRD story map before splitting.
- The allow-list of correctable fields is not settled and must be agreed before build. Assumption: it starts with condition result and note, and loan due date and return time. Recorder and audit fields are never correctable.
- US-023 sends wrong tool selection here, but `Allocation.tool_id` is immutable and the application role cannot delete loans or allocations. How to correct a wrong tool or borrower needs a technical design decision. Assumption: neither field is correctable until then.
- How to undo a mistaken return, or correct a loss when a lost tool is found (including its retired state), is not settled. Assumption: these are not supported until the design defines the allocation and tool-state changes.
- `POST /disputes/{id}/resolution` has no idempotency key in the design. Assumption: a repeat gets 409 because the dispute is already closed, and the screen then shows the saved decision.
- What members see of old values and decision reasons is not settled. Assumption: they see the current value, the dispute decision and its reason.
- How corrections affect reminders already scheduled and pilot measures is not settled. Assumption: reminders use the corrected due date through the existing send-time recheck.
