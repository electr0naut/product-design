---
id: US-054
title: Record corrections and objections, and restrict or block data
epic: E08
traces_to: [BR-013, NFR-002, NFR-005]
depends_on: [US-001, US-002, US-003, US-005, US-020, US-022, US-028, US-029, US-030, US-040, US-041, US-042, US-043, US-044, US-053]
components: [Privacy Operations Module, Privacy API, /api/data-requests, DataRequest, LedgerEntry, Restore Ledger Store, Member, Member Module, Records Module, Reservation Module, Lending Module, Loan Text Module, Notification Module, CorrectionOrDispute, AuditEvent, Job, Job Worker, Web Client]
creates: [LedgerEntry, Restore Ledger Store]
priority: Must
estimate: XL
status: Draft
---

# US-054: Record corrections and objections, and restrict or block data

**As a** lending-point administrator, **I want** to record corrections and objections and to restrict or block a person's data, **so that** its use follows the controller's decision.

## Acceptance Criteria
- [ ] Given a verified request, when I record a correction, objection, restriction, blocking or lifting of a restriction with a decision and reason, then the DataRequest is saved and the action is audited with actor and time. A refused decision changes no personal data.
- [ ] Given an approved correction, when it is applied, then the current value changes and the correction history stays attributable. A stale edit is rejected with `409 stale_version`.
- [ ] Given an approved restriction or blocking, when the pending decision is committed, then the data is immediately hidden from ordinary use. Only purposes that a module has explicitly declared as approved can read it, and this is enforced on the server.
- [ ] Given a member whose privacy state does not permit lending or messaging, when someone attempts a reservation or check-out, or a reminder is due, then the action is refused or the reminder is suppressed according to the declared purpose rules.
- [ ] Given the Restore Ledger Store is unavailable, when I approve a restriction or blocking, then the data stays hidden, the request stays pending and is not reported complete, and the ledger write is safely retried. It is marked complete only after the off-host write is confirmed.
- [ ] Given a volunteer or member, or an administrator without verified MFA, when they try to create or change a data decision, then the server refuses it.

## Technical Notes
- Uses `GET, POST /api/data-requests` with the actions `correction`, `objection`, `restriction`, `blocking` and `lift_restriction`.
- Member privacy states are `normal`, `restricted`, `blocked` and `erased` (the last is applied by US-055). Shared query functions enforce them, and each module declares which purposes may read non-normal records.
- Order of work: commit the pending DataRequest and LedgerEntry (hiding the data), write and confirm the off-host entry, apply any irreversible change, then mark the request complete.
- LedgerEntry holds a pseudonymous subject ID, action (`restrict`, `block` or `lift`), scope without direct identifiers, sequence and times. A `lift` is honoured only in sequence.
- The Restore Ledger Store is off-host, versioned and separate from database backups. The application credential is write-only and the restore credential is separate.
- Corrections to loan records use the CorrectionOrDispute behaviour from US-044, including a new conflict check when availability changes.

## Tasks
- [ ] Add the LedgerEntry migration and sequence, and the Restore Ledger Store adapter with a write-only credential and confirmed writes.
- [ ] Add a Job Worker retry for entries not yet stored off-host, and expose entries older than 5 minutes as an alert signal.
- [ ] Add the correction, objection, restriction, blocking and lift actions to the Privacy Operations Module and `/api/data-requests`, with version checks and audit.
- [ ] Build the shared privacy-state query functions and apply them in the Member Module and Records Module.
- [ ] Apply purpose rules in the Reservation Module, Lending Module, Loan Text Module and Notification Module, including overdue and reminder-problem lists and the final check before sending.
- [ ] Add Web Client screens for recording decisions and showing pending or complete states.
- [ ] Add privacy-state tests across every existing endpoint and role, plus ledger outage, retry, sequence and lift tests.

## Open Questions
- This is too big for 1-3 days. Suggested split: (a) LedgerEntry, store adapter and retry; (b) decision actions and screens; (c) privacy-state enforcement across modules and its tests.
- The design says to design privacy-state checks and ledger interfaces from the start. Assumption: earlier stories use interfaces that this story completes.
- Assumption: this story creates LedgerEntry and the Restore Ledger Store. The design also records access revocations (US-004) and safety blocks (US-034) in the ledger, and both have earlier IDs. If either story needs the ledger when built, move creation there and make this story depend on it. US-034 would then also need a place in the dependency order.
- The controller must define the difference between restriction, blocking and the effect of an objection, and which purposes may read each state (including safety follow-up, open loans and overdue follow-up).
- The PRD and design do not settle what happens to existing reservations or open loans of a restricted or blocked person. Assumption: nothing is cancelled automatically.
- LedgerEntry has no correction action. Assumption: corrections are not replayed from the ledger, so a restore can lose a correction made after the backup. The controller and engineering lead must decide how to reconcile this.
- Assumption: an objection is recorded only, unless the controller's decision also calls for restriction or blocking.
- Assumption: US-068 delivers the operator alert for late ledger entries. Stories added later, including the fallback copy (US-063) and exports, must use the shared privacy-state functions.
