---
id: US-049
title: Enter paper records with their actual times
epic: E08
traces_to: [BR-024, BR-023, NFR-006]
depends_on: [US-019, US-020, US-021, US-022, US-023, US-024, US-025, US-026, US-028, US-032, US-033, US-042]
components: [Continuity, AllocationEngine, Lending, SafetyControl, WebClient, ApiService, PrimaryDatabase, JobRunner, RecoveryLedger, EG-Continuity, "POST /backdated-events", "POST /reconciliations", "GET /operations/{key}", ReconciliationRecord, BackdatedEvent, ReconciliationException, Allocation, Loan, LoanRenewal, ConditionRecord, Acknowledgement, Reservation, ReservationIssue, SafetyReport, ToolBlock, WarningTarget, AuditEvent, IdempotencyRecord, RecoveryLedgerEntry]
priority: Must
estimate: XL
status: Draft
---

# US-049: Enter paper records with their actual times

**As a** volunteer, **I want** to enter paper records with their actual times, **so that** the system catches up after an outage.

## Acceptance Criteria
- [ ] Given an open outage record, when a volunteer enters paper events oldest first, then each is saved in its own transaction. It keeps the actual time, entry time, entering user and any paper reference, is marked as backdated where the record supports it and is audited.
- [ ] Given a paper loan that overlaps another allocation or conflicts with recorded history or current state, when it is entered, then the fact is saved with a visible `ReconciliationException`, never as a normal check-out. If the loan is still open, its allocation is not enforced and no new enforced claim can overlap it.
- [ ] Given a tool that was blocked when a paper loan says it was lent, when the event is entered, then an exception is saved with `incident_required` set and the block stays open.
- [ ] Given a paper return, including for a late, blocked or retired tool, when it is entered, then the return is recorded and no block is cleared. Given a paper block, then it applies at once, together with its warning targets and reservation flags.
- [ ] Given missing paper data or an event whose records cannot be identified, when it is entered, then no value is invented. Missing data is shown as an exception, and an unmatched event stays `needs_review`.
- [ ] Given a lost response or a repeated entry with the same `client_event_id` or idempotency key, when it is resubmitted, then no duplicate is created. A failed save keeps the form data and shows "Not saved" or "Result unknown", and the same key with a different payload returns 409.

## Technical Notes
- `POST /backdated-events` (volunteer, coordinator) takes `client_event_id`, `outage_id`, `kind`, `occurred_at`, `paper_ref` and a payload. Kinds are check-out, check-in, renewal, block, acknowledgement, reservation and cancellation. `BackdatedEventIn` validates each one.
- `POST /reconciliations` with `open_outage` creates the `ReconciliationRecord` (coordinator).
- Results are `applied`, `applied_with_exception` or `needs_review`. Exception kinds are `overlap`, `blocked_tool_lent`, `missing_data` and `state_conflict`.
- Only `AllocationEngine` writes `Allocation` and `ReservationIssue`. Lock `Member`, then `Tool`. An exception loan has `is_exception = true`. Its open allocation has `enforced = false` and an `exception_id`.
- Any open loan prevents another normal check-out. Normal rules are evaluated against both recorded history and current state.
- `Loan` uses `entry_mode`, `return_entry_mode`, `checkout_entered_at` and `return_entered_at`.
- Paper blocks reuse the US-032 block service and US-033 warning targets. The ledger job commits with the block, and a ledger failure never delays it.
- US-017 may have created a minimal `ReconciliationException` schema. This story owns its behaviour.

## Tasks
- [ ] Add or extend the `ReconciliationRecord`, `BackdatedEvent` and `ReconciliationException` models and migrations, plus the `open_outage` action.
- [ ] Add `POST /backdated-events` with per-kind validation, role checks, idempotency, audit and saved-result lookup.
- [ ] Add backdated check-out and check-in through `Lending` and `AllocationEngine`, including condition gaps and returns that must always be recordable.
- [ ] Add exception allocations and history and current-state conflict checks in `AllocationEngine`, flagging affected reservations, with concurrency and direct-database regression tests.
- [ ] Add backdated blocks through `SafetyControl`, including warning targets, the `RecoveryLedger` job and blocked-tool incident flags.
- [ ] Add backdated renewal, reservation, cancellation and acknowledgement handling, with tests.
- [ ] Add the `WebClient` paper-entry flow in `es` and `ca`, with a clear result and exception state, keeping data after errors.

## Open Questions
- Estimate is XL. Assumption: split into (a) outage and event records, the endpoint, check-out, check-in and exception allocations; (b) block, renewal, reservation, cancellation and acknowledgement; and (c) the `WebClient` entry flow. Each part includes its own tests and may need further splitting at Gate A. Keep US-049 until the owner approves new IDs.
- The owner and Engineering Lead still need to accept the proposed handling of backdated conflicts: record the facts as exceptions and review the incident.
- Only coordinators may open an outage or call `GET /reconciliations`, but volunteers need an `outage_id` to enter events. Assumption: a coordinator opens the outage and the design adds a minimal way for volunteers to select open outages. This needs a design change.
- The design shows full payloads only for check-out, check-in and block. It does not define the other four kinds.
- `ConditionRecord.result`, `Loan.due_date` and other fields may be required while paper data is missing. Assumption: no placeholder is stored as fact. The design must say how an incomplete check-out is represented, as `PaperCheckOut` requires a due date.
- The entering user may not be the volunteer who handled the tool, and no field records the original handler.
- `PaperBlock` does not say how a safety report's source, receipt time, receipt confirmation or responsible person are recorded.
- US-033 asks whether a paper loan or reservation involving an already blocked tool adds a warning target. Assumption: staff handle it through incident review until this is settled.
- Assumption: a refusal for state reasons does not discard a physical event; it becomes an exception. How this applies to paper reservations and cancellations, which are not physical handovers, needs agreement.
- Whether backdated entries count as app returns must be fixed before the pilot. Their screen time is excluded from speed measures.
