---
id: US-049
title: Enter paper records with their actual times
epic: E08
traces_to: [BR-024, BR-023]
depends_on: [US-002, US-003, US-004, US-005, US-006, US-007, US-008, US-017, US-018, US-019, US-020, US-021, US-022, US-023, US-024, US-025, US-026, US-028, US-032, US-048]
components: [Continuity, AllocationEngine, Lending, SafetyControl, ApiService, IdentityAccess, JobRunner, RecoveryLedger, WebClient, Localisation, PrimaryDatabase, POST /backdated-events, POST /reconciliations, "GET /operations/{key}", ReconciliationRecord, BackdatedEvent, ReconciliationException, LendingRuleVersion, TextVersion, Member, Tool, Reservation, ReservationIssue, Allocation, Loan, LoanRenewal, ConditionRecord, Acknowledgement, SafetyReport, ToolBlock, WarningTarget, IdempotencyRecord, Job, AuditEvent]
creates: [POST /backdated-events, POST /reconciliations, ReconciliationRecord, BackdatedEvent, ReconciliationException]
priority: Must
estimate: XL
status: Draft
---

# US-049: Enter paper records with their actual times

**As a** volunteer, **I want** to enter paper records with their actual times, **so that** the system catches up after an outage.

## Acceptance Criteria
- [ ] Given a coordinator has opened an outage record, when a volunteer or coordinator enters a paper check-out, check-in, renewal, block, acknowledgement, reservation or cancellation, oldest first, then each event is applied in its own transaction. The actual time, entry time, recorder and any paper reference are kept, the domain record is marked as backdated where the model supports it, and an `AuditEvent` is saved.
- [ ] Given a paper event that overlaps another allocation, conflicts with the recorded history or current state, or shows a loan of a blocked tool, when it is saved, then the physical fact is recorded as a visible exception and never as a normal check-out. An open exception loan gets a non-enforced allocation that stops any new overlapping claim. No block is cleared, and a blocked-tool loan also sets `incident_required`.
- [ ] Given a paper return of a late, blocked or retired tool, when it is entered, then the return can always be recorded. If its loan or tool cannot be matched, the event is kept as `needs_review` and no identity is guessed.
- [ ] Given a paper block, or a paper check-in noting a safety concern, when it is entered, then the block applies immediately with its actual effective time. Warning targets and affected reservation flags are created, and a recovery ledger job is committed with the block. A ledger failure does not undo the block.
- [ ] Given a paper sheet with no condition result or other non-identifying data, when it is entered, then nothing is invented. The gap is recorded as a `missing_data` exception.
- [ ] Given a lost response or a double submission, when the same event is retried with the same `client_event_id` and idempotency key, then it is saved only once. Reusing the key with a different payload returns 409, and the entry screen keeps the data and shows saved, not saved or result unknown.

## Technical Notes
- `POST /backdated-events` (V, C) takes `client_event_id`, `outage_id`, `kind`, `occurred_at`, an optional `paper_ref` and a payload validated per kind.
- This story introduces `POST /reconciliations` (C) with the `open_outage` action. US-050 adds the other actions.
- New entities are `ReconciliationRecord`, `BackdatedEvent` and `ReconciliationException`. Event results are `applied`, `applied_with_exception` or `needs_review`.
- Only `AllocationEngine` writes `Allocation` and `ReservationIssue`. Lock order is `Member`, then `Tool`.
- An exception loan has `is_exception = true`. If it is still open, its allocation has `enforced = false` and references the exception. The `allocation.exception_id` foreign key and the trigger behaviour in `integrity.sql` must be added or checked by migration, because `Allocation` is created earlier (US-017).
- `Lending` handles loans, renewals, conditions and acknowledgements (`Loan`, `LoanRenewal`, `ConditionRecord`, `Acknowledgement`). `SafetyControl` handles blocks (`SafetyReport`, `ToolBlock`, `WarningTarget`).
- Entry times use `checkout_entered_at` and `return_entered_at` on `Loan`; blocks use `applied_at` and `effective_at`.
- `GET /operations/{key}` resolves unknown results. `BackdatedEvent.payload` may hold personal data and must be covered by erasure and retention.

## Tasks
- [ ] Add the `ReconciliationRecord`, `BackdatedEvent` and `ReconciliationException` migrations in `PrimaryDatabase`, including the `Allocation` exception reference, and add the `open_outage` action to `POST /reconciliations`.
- [ ] Add `POST /backdated-events` in `Continuity` with a typed payload for each kind, unique `client_event_id`, `IdempotencyRecord` handling, role checks and audit.
- [ ] Apply reservation and cancellation events through `AllocationEngine`, checking `LendingRuleVersion` and eligibility and flagging conflicts in `ReservationIssue`.
- [ ] Apply check-out, check-in, renewal and acknowledgement events through `Lending` and `AllocationEngine`, with actual and entry times and the `TextVersion` that was shown.
- [ ] Apply paper blocks through `SafetyControl`, with warning targets and a `RecoveryLedger` `Job` run by `JobRunner`.
- [ ] Add exception and non-enforced allocation handling, with direct database tests that no new claim can overlap an open exception and that no block is cleared.
- [ ] Build the localised entry flow in `WebClient`, with oldest-first guidance, preserved input and operation status.
- [ ] Add integration tests for contradictory open loans, blocked-tool loans, missing data, out-of-order entry and retries.

## Open Questions
- Estimate is XL. Suggested split, each part needing its own story ID in the PRD story map: (a) outage record, event intake and idempotency; (b) check-out and check-in with exceptions; (c) reservation, cancellation, renewal and acknowledgement; (d) paper blocks and the entry screens.
- The owner and Engineering Lead have not accepted the PRD proposal to record conflicting backdated loans as exceptions and review the incident. It is assumed here. A blocked-tool loan counting against the pilot's zero target is also a proposal.
- Only coordinators may call `POST /reconciliations`, while volunteers enter events that need an `outage_id`. Assumption: a coordinator opens the outage first. The design does not say how a volunteer finds its ID, because `GET /reconciliations` is coordinator only. Assumption: this must be settled before build, for example by limited volunteer access to open outage IDs.
- The design shows payloads only for check-out, check-in and block. The fields for the other four kinds, and how a paper acknowledgement's method and witness are captured, are assumed to follow the matching live schemas.
- Resolution works on an `exception_id`. Assumption: every `needs_review` event also gets a `ReconciliationException` so that it can be resolved. The design does not say how an unmatched event is corrected and re-applied, or which tool an event with an unknown tool refers to, although `tool_id` is required on an exception.
- Assumption: the server accepts events entered out of order, evaluates each against history and current state, and flags conflicts. The design asks for oldest-first entry but does not say whether the server enforces it.
- The design does not settle when a paper block with reason `reported_unsafe` also creates a `SafetyReport`, or where its receipt details and responsible person come from.
- Assumption: a backdated event for a restricted or anonymised person is still recorded as a fact. The controller must confirm this.
