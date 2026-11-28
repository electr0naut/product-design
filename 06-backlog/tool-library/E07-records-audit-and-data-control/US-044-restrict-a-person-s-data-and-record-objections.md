---
id: US-044
title: Restrict a person's data and record objections
epic: E07
traces_to: [BR-026, BR-023, NFR-010]
depends_on: [US-019, US-021, US-037, US-042, US-043]
components: [WebClient, ApiService, RecordsDataControl, MemberPrivacy, AllocationEngine, Reminders, JobRunner, RecoveryLedger, PrimaryDatabase, "GET /data-requests", "POST /data-requests", "POST /reservations", DataRequest, Member, Reminder, Job, RecoveryLedgerEntry, AuditEvent]
priority: Must
estimate: L
status: Draft
---

# US-044: Restrict a person's data and record objections

**As a** coordinator, **I want** to restrict or block a person's data and record objections, **so that** processing follows the controller's decision.

## Acceptance Criteria
- [ ] Given a restriction request, when the coordinator applies a restriction, then `processing_restricted` is set, and the data request evidence, audit event and recovery ledger job commit in one transaction.
- [ ] Given a restricted member, when anyone tries to create a new booking for them or a reminder is about to be sent, then the booking is refused with a specific reason and the reminder is suppressed. Returns and safety warnings remain available to staff.
- [ ] Given an objection, when the coordinator records it and the controller's decision, then the objection time, decision, status and evidence are kept and audited, a ledger entry is queued and processing changes as the decision requires.
- [ ] Given a restricted member, when the coordinator lifts the restriction after a recorded controller decision, then new processing is allowed again and the lift is audited and added to the ledger. Suppressed past reminders are not sent.
- [ ] Given that the recovery ledger store is unavailable, when a restriction or objection is saved, then it takes effect locally at once, the ledger job retries, and an entry unshipped after 5 minutes raises a signal for alerting.
- [ ] Given a user who is not a coordinator, or a stale or invalid request state, when an action is submitted, then it is refused and no flag or evidence changes.

## Technical Notes
- `POST /data-requests` actions `record_decision`, `restrict`, `lift_restriction` and `close`; types `restriction` and `objection`.
- `Member.processing_restricted` and `Member.objection_recorded_at`. `AllocationEngine` refuses new bookings while holding the `Member` then `Tool` locks. `Reminders` rechecks restriction and objection decisions just before sending.
- `RecoveryLedgerEntry` actions `restriction`, `restriction_lifted` and `objection` hold identifiers only. The ledger credential is write-only. No external call happens inside the lock or transaction.
- US-053 reapplies these entries after a restore. US-054 delivers the operator alert.

## Tasks
- [ ] Extend `/data-requests` with restriction, lift and objection actions, state and version rules, evidence and audit.
- [ ] Enforce restriction on new bookings in `AllocationEngine`, with a concurrency test and a test that returns and safety warnings still work.
- [ ] Suppress reminders in `Reminders` for restriction or an objection decision, rechecked at send time.
- [ ] Add ledger entries and an idempotent shipping job for the three actions through `RecoveryLedger`, with retry and a lag signal.
- [ ] Build the restriction and objection controls and status display in `WebClient`, showing staff only what they need.

## Open Questions
- Assumption: legal "blocking" of data before deletion is different from the processing restriction delivered here. The design has a `blocked_data` status but no API action, access rule or storage behaviour for it. The controller and a privacy adviser must define it. If it needs separate storage or access controls, add a story or treat this as XL and split it into (a) restriction and objection and (b) data blocking. US-045 cannot be accepted until this is settled.
- Assumption: as the design proposes, restriction suppresses reminders and blocks new bookings. The effect on walk-in check-out, renewal, collection of an existing reservation, existing future reservations, metrics and exports is not settled.
- Assumption: recording an objection does not change processing by itself. Only the controller's recorded decision does, and the `Member` model has no field that says which processing that decision stops.
- Assumption: suppressed reminders still need a route for manual follow-up. Whether and how staff may contact a restricted member is the controller's decision.
- Assumption: this story builds or reuses the `RecoveryLedger` shipping mechanism. If a safety block story (E05) builds it first, add that story to `depends_on`.
- Assumption: collection reminders (US-035) apply the same suppression check when they are built.
