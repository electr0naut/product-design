---
id: US-025
title: Check in a tool with its condition
epic: E04
traces_to: [BR-005, BR-015, NFR-001, NFR-004]
depends_on: [US-023, US-032]
components: [WebClient, ApiService, Lending, AllocationEngine, SafetyControl, RecoveryLedger, JobRunner, PrimaryDatabase, PilotEvidence, Localisation, GET /api/v1/loans, POST /api/v1/loans/{id}/return, GET /api/v1/operations/{key}, Loan, ConditionRecord, Allocation, ReservationIssue, SafetyReport, ToolBlock, WarningTarget, Job, AuditEvent, IdempotencyRecord]
priority: Must
estimate: L
status: Draft
---

# US-025: Check in a tool with its condition

**As a** volunteer, **I want** to check in a tool with a "no issue" or noted condition result, **so that** its return and condition are recorded quickly.

## Acceptance Criteria
- [ ] Given an open loan, when the volunteer chooses "no issue" or enters a note and saves without a block, then the return time, recorder and incoming `ConditionRecord` are saved and the allocation is released in one transaction. Under the technical design's test conditions, the client-measured save p95 is under 3 s. Screen time is recorded so that, with observation, the NFR-004 targets can be checked: median under 30 s and no more than 15 s longer than the current method.
- [ ] Given the check-in form, when it opens, then no result is preselected and "no issue" takes one action. If the volunteer saves without a result, or chooses "issue noted" without a note, nothing is saved and the entered data is kept.
- [ ] Given an open loan that is overdue, or whose tool is blocked or retired, when a valid check-in is saved, then the return is accepted. Existing blocks stay open and the tool's retired state does not change.
- [ ] Given a safety concern at check-in, when the volunteer selects a block reason and saves, then the return, condition, any safety report, block, warning targets, allocation release and flags on affected reservations commit together. The tool is never available in between. A failure to ship the recovery ledger entry does not undo or delay the block.
- [ ] Given a check-in with a block, when the transaction cannot be saved, then neither the return nor the block is saved and the screen says so clearly. It tells the volunteer to mark the physical tool, withhold it, add it to the fallback list and record the report on paper.
- [ ] Given a lost response, repeated submission, stale loan version or already closed loan, when check-in is checked or submitted, then no second return or condition record is created. A retry with the same key returns the original result, and a stale or new conflicting request gets 409. An unknown result is shown as "Result unknown" until checked, with the paper fallback if it cannot be checked.

## Technical Notes
- `POST /api/v1/loans/{id}/return` (Volunteer, Coordinator) takes `CheckIn`: `version`, `condition`, optional `block` (`reason`, optional `report`) and optional `task_duration_ms`.
- `GET /api/v1/loans` supports finding the open loan after the tool is selected by search or typed code.
- Lock the tool, close the loan, save the condition, apply the block through `SafetyControl`, create `WarningTarget` rows, and have `AllocationEngine` release the allocation and write `ReservationIssue`.
- Releasing an allocation always passes the guard. Late-return issues are rechecked live.
- The recovery ledger `Job` commits with the block and runs at once. No external call happens while the tool lock is held.
- A return note records facts only, including when someone else brings the tool back. It assigns no fault.
- Corrections, including a wrong tool selected, go through US-041.

## Tasks
- [ ] Implement the `Lending` return transaction and `POST /api/v1/loans/{id}/return` with version check, condition record, audit and idempotency.
- [ ] Add the `AllocationEngine` release operation, including live late-return issue handling.
- [ ] Integrate `SafetyControl` into check-in so that report, block, warning targets, reservation flags and the `RecoveryLedger` job commit atomically.
- [ ] Add `Lending` and `SafetyControl` integration tests for late, early, blocked and retired returns, failed block saves, ledger failure, repeated and stale requests, and no availability gap under concurrent reservation and check-out.
- [ ] Add the role-filtered open-loan lookup to `GET /api/v1/loans`, with member ownership tests.
- [ ] Build the `WebClient` check-in flow with the one-action "no issue", optional block, save states, block failure instructions and Spanish and Catalan `Localisation` keys.
- [ ] Add check-in `PilotEvidence` timing and the NFR-001 save-time test.

## Open Questions
- Assumption: no story in this epic covers lost-tool closure through `POST /api/v1/loans/{id}/loss`. PRD 4.4 and the technical design describe it, but the E04 story map has no ID for it. The product owner must assign it to a story. It is not part of this one.
- Assumption: how to handle partial returns is not settled. The loan has a single return time, so there is no separate partial-return state.
- Assumption: it is not settled whether the `reported_unsafe` reason requires a `SafetyReport`, or who the responsible person on a report created at check-in is.
- Assumption: US-032 provides the reusable block operation. Ownership of warning target creation between US-032 and US-033 must be agreed. This check-in must still create the targets, and recording warnings stays in US-033. If US-032 provides neither block flags nor warning targets, split the block-at-check-in work into its own pull requests and re-estimate (likely XL).
- Assumption: if a check-in with a block fails, the volunteer should not save the return without the block, because the tool could become available. The runbook needs to confirm how the return is then recorded.
- Assumption: a tool returned with "issue noted" and no block stays lendable. The pilot site has not settled which conditions require a block.
