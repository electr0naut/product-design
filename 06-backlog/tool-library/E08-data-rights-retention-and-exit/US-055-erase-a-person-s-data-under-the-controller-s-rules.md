---
id: US-055
title: Erase a person's data under the controller's rules
epic: E08
traces_to: [BR-013, NFR-005, NFR-008]
depends_on: [US-001, US-003, US-004, US-005, US-020, US-028, US-029, US-030, US-031, US-034, US-035, US-041, US-044, US-053, US-054]
components: [Privacy Operations Module, Privacy API, /api/data-requests, DataRequest, LedgerEntry, Restore Ledger Store, privacy role, Identity Module, Member, UserAccount, Session, AccountToken, Reservation, ReservationFlag, WarningRecord, Loan, ConditionRecord, Acknowledgement, SafetyReport, ToolStatusEvent, ReminderDelivery, CorrectionOrDispute, AuditEvent, Object Store, Job Worker, Web Client]
creates: [privacy role]
priority: Must
estimate: XL
status: Draft
---

# US-055: Erase a person's data under the controller's rules

**As a** lending-point administrator, **I want** to erase a person's data under the controller's rules, **so that** data is removed or blocked as required.

## Acceptance Criteria
- [ ] Given a verified and approved erasure request with its scope, when it is applied, then identifying fields in scope, including relevant free text, are removed or replaced, and anything the decision says to keep is retained only as specified, blocked where required.
- [ ] Given the person has a sign-in account, when erasure removes their access, then all their sessions and unused account tokens are revoked. Erasure is refused if it would remove the last administrator.
- [ ] Given the person has an open loan, an open dispute, or a damage or injury record, when I start erasure, then I am shown these and nothing irreversible happens to the affected data until the controller's decision to block, hold or erase it is recorded.
- [ ] Given the off-host ledger write has not been confirmed, when erasure is processed, then no irreversible change is applied, the request stays pending and the data in scope stays hidden from ordinary use.
- [ ] Given an erasure fails part way, when the run ends, then the request shows `partial_failure`, an alert signal is raised, completion is not reported and a rerun finishes safely without damaging retained records.
- [ ] Given erasure completes, when the database, audit events and earlier export files are checked, then no erased personal data remains beyond what the decision allows, earlier exports of that person cannot be downloaded, and the erasure itself is audited without the erased values.

## Technical Notes
- Uses `POST /api/data-requests` with `action: erasure`, a decision, reason, `identity_verified` and scope. Requires an administrator with MFA.
- Follow the privacy decision order from US-054. The LedgerEntry action is `erase` and contains no direct identifiers.
- The application database role cannot update or delete append-only records. The separate privacy role performs approved erasure and redaction, and only Privacy Operations code and jobs use it.
- `Member.privacy_state` becomes `erased` where appropriate. A retained random ID is pseudonymous data, not anonymous data.
- US-067 must replay `erase` entries during a restore before users get access. This story provides an idempotent replay operation for it.

## Tasks
- [ ] Add the privacy role and its grants by migration, with a separate connection used only by the Privacy Operations Module and its jobs, and tests that the application role cannot alter append-only records.
- [ ] Write an erasure map covering every personal field and free-text field in each listed entity, plus export objects in the Object Store.
- [ ] Add hold detection for open loans, disputes, and damage or injury records, and record the controller's decision for each in the DataRequest scope.
- [ ] Add an idempotent erasure operation in the Privacy Operations Module and Job Worker, following the ledger order, with `partial_failure` reporting.
- [ ] Revoke Sessions and AccountTokens through the Identity Module, keeping the last-administrator protection.
- [ ] Add Web Client erasure screens showing scope, holds, an irreversible-action confirmation and status.
- [ ] Add tests for the erasure map, ledger outage, partial failure and rerun, replay, and removal of earlier exports.

## Open Questions
- This is too big for 1-3 days. Suggested split: (a) privacy role and erasure map; (b) holds, decision scope and screens; (c) execution, ledger ordering, failure recovery and replay.
- The controller must approve the erasure map: for each record class, whether to erase, redact, block or keep, including acknowledgements, safety reports, warnings, corrections, audit events, delivery records and DataRequest reasons.
- Assumption: where the controller has not decided how to treat a record class, erasure stays pending for it and is not reported complete. How a partly held request is finally closed is not settled.
- Backups keep erased data until they expire. The choice of 30 or 35 days is pending, and replay after a restore is covered by US-067.
- Assumption: free text about this person in other people's records needs a human review. The design gives no way to find it reliably.
- The design does not say how logs, provider-held email data, monitoring data or paper fallback copies are erased. Assumption: these follow documented manual procedures.
