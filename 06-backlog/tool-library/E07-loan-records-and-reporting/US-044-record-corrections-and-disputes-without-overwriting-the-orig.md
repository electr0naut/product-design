---
id: US-044
title: Record corrections and disputes without overwriting the original
epic: E07
traces_to: [BR-012, NFR-005]
depends_on: [US-019, US-028, US-031, US-034, US-035, US-036, US-041, US-043]
components: [Web Client, API Application, Records Module, Availability Engine, Lending Module, Notification Module, Identity Module, Audit Module, Localisation Module, /api/records, "/api/records/{id}/corrections", "/api/records/{id}/corrections/{correctionId}", CorrectionOrDispute, ConflictRecord, Loan, Allocation, ConditionRecord, Acknowledgement, SafetyReport, ToolStatusEvent, WarningRecord, ReminderDelivery, AuditEvent]
creates: ["/api/records/{id}/corrections", "/api/records/{id}/corrections/{correctionId}", CorrectionOrDispute, ConflictRecord]
priority: Must
estimate: XL
status: Draft
---

# US-044: Record corrections and disputes without overwriting the original

**As a** volunteer authorised to view records, **I want** to record corrections and disputes without overwriting the original entry, **so that** a wrong history can be challenged and traced.

## Acceptance Criteria
- [ ] Given I have `view_records` and a loan, condition, report, status event, warning or acknowledgement record, when I add a correction or dispute with a reason, then a new entry keeps the original and proposed values, who raised it and when, an audit event is written, and the records view distinguishes current from original values.
- [ ] Given an open dispute, when an authorised person records the outcome and its reason, then the decision, decider and time are saved, the original entry and the dispute stay visible, and the product makes no automatic judgement, score or ban.
- [ ] Given an invalid correction, such as a return before check-out, or one with no reason, when I submit it, then it is rejected with an explanation, nothing changes and the entered data is kept on screen.
- [ ] Given a change to a planned due date that conflicts with another allocation, when I submit it, then it is refused with `allocation_conflict`. If it does not conflict, the allocation is updated, old pending reminders are cancelled, and reminders for the new date are created or reactivated without duplicates.
- [ ] Given a correction that states what physically happened and conflicts with availability, when it is saved, then it is kept, a conflict record is opened, and further allocation of that tool is refused while the conflict is unresolved.
- [ ] Given a retried submission, a stale record version or a user without `view_records`, when the request is processed, then a matching retry creates no second entry, a stale write returns `409 stale_version`, and an unauthorised request is refused and logged.

## Technical Notes
- `POST /api/records/{id}/corrections` takes `target_type`, `kind`, `proposed` and `reason`. `PATCH /api/records/{id}/corrections/{correctionId}` records the outcome using the `Resolution` schema. The PATCH endpoint is a design addition.
- `CorrectionOrDispute` holds `original_value`, `proposed_value`, `reason`, `outcome`, `outcome_reason`, `raised_by`, `decided_by` and `version`.
- A `Loan` row holds current values, and each correction keeps the previous and new values. The application database role cannot update or delete acknowledgements, condition records, status events, warnings or audit events, so corrections to these are added entries.
- Only the Availability Engine may change an `Allocation`. It locks the tool row first. Conflicting physical facts use a `conflicted` allocation, including explicit checks for historical overlaps between actual loan times. The `ex_allocation_overlap` constraint covers active allocations.
- A due-date change reschedules `ReminderDelivery` through the Notification Module.
- Writes require CSRF protection. Record-creating requests require `Idempotency-Key`.
- Member self-service disputes (`/api/me/disputes`) belong to US-059.

## Tasks
- [ ] Add the `CorrectionOrDispute` model, migration, role grants and the add-entry service with original-value capture and audit (Records Module, Audit Module, CorrectionOrDispute, AuditEvent).
- [ ] Add the POST endpoint with per-target validation, idempotency and permission checks for all six target types (API Application, Identity Module, /api/records/{id}/corrections, Loan, ConditionRecord, Acknowledgement, SafetyReport, ToolStatusEvent, WarningRecord).
- [ ] Add dispute and correction outcomes with version checks (/api/records/{id}/corrections/{correctionId}, Records Module, CorrectionOrDispute).
- [ ] Apply loan date and time corrections under the tool lock, refusing planned-date conflicts (Availability Engine, Lending Module, Loan, Allocation).
- [ ] Add the `ConflictRecord` model, save conflicting physical facts, and refuse allocation while a conflict is open (Availability Engine, ConflictRecord, Allocation).
- [ ] Cancel and recreate or reactivate reminders after a due-date correction, with duplicate tests (Notification Module, ReminderDelivery).
- [ ] Show original and current values in the records view and add correction, dispute and outcome forms in both languages (Web Client, Localisation Module, /api/records).
- [ ] Add integration tests for invalid corrections, immutability, retries, stale writes and concurrent allocation (Records Module, Availability Engine).

## Open Questions
- This is bigger than 3 days. Proposed split: (a) entries, validation, audit and display for all target types, without changing availability; (b) dispute and correction outcomes; (c) loan corrections that change availability, including conflicts; (d) reminder rescheduling. All four are needed to complete this Must story.
- Assumption: this is the earliest story in the suggested build order that needs `ConflictRecord`, so it creates it. US-064 and US-065 should depend on this story. If an earlier story, such as US-019, already introduces the table for the open-conflict check, ownership must move there.
- US-065 provides conflict resolution through `/api/conflicts` and comes later in the build order. Until it is built, a conflict opened here has no designed way to be resolved, so the tool stays unavailable for allocation. The `ConflictRecord.kind` value and whether such a conflict counts as outage-created are also undefined. Assumption: it does not count as outage-created.
- The PRD does not say which fields may be corrected for each target type, or how a correction becomes current. In particular, it is unclear whether a correction applies when added or only after a decision. Assumption: a correction applies when saved, and a dispute changes nothing until a person records an outcome and any resulting correction.
- Allowed outcome values, who may decide a dispute, and whether the person who raised it may decide it are not settled.
- A safety-related correction must not be assumed to release or lift a block. Assumption: release stays only with US-036.
- The design does not say how a correction affects reservation flags, or how free text in correction entries is redacted or retained under erasure rules.
- The `Resolution` schema repeats `id` although the path already has `correctionId`. The `proposed` object also needs typed contracts before this story is built.
