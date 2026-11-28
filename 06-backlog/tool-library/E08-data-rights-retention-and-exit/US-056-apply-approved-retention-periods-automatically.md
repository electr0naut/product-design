---
id: US-056
title: Apply approved retention periods automatically
epic: E08
traces_to: [BR-013, NFR-008, NFR-011]
depends_on: [US-001, US-003, US-005, US-020, US-021, US-028, US-029, US-030, US-031, US-034, US-041, US-044, US-053, US-054, US-055, US-068]
components: [Privacy Operations Module, Privacy API, /api/retention-settings, RetentionSetting, retention job, Job, Job Worker, LedgerEntry, Restore Ledger Store, privacy role, Member, UserAccount, Reservation, Loan, ConditionRecord, Acknowledgement, SafetyReport, ReminderDelivery, ProviderEvent, CorrectionOrDispute, AuditEvent, Notification Module, Object Store, Web Client]
creates: [/api/retention-settings, RetentionSetting, retention job]
priority: Must
estimate: XL
status: Draft
---

# US-056: Apply approved retention periods automatically

**As a** lending-point administrator, **I want** configured retention periods applied automatically, **so that** records are not kept longer than approved.

## Acceptance Criteria
- [ ] Given I have an MFA-verified administrator session, when I set a record class's period, action and approval reference and enable it, then the setting is saved and the change is audited.
- [ ] Given a setting lacks a period, action or approval reference, when I try to enable it, then it is rejected. On a new installation every setting is disabled, and no proposed BRD period is applied.
- [ ] Given an enabled setting, when the retention job runs, then it applies the approved action only to records of that class that are due, leaves others unchanged and records the result without personal data.
- [ ] Given a due record is subject to a hold, such as an open loan, an open dispute or a damage or injury record under review, when the job runs, then the record is not erased and is reported as held.
- [ ] Given a run fails part way, when the failure is detected, then it is reported as partial, an alert is raised, completion is not reported and a rerun is safe.
- [ ] Given the scheduled run does not happen, when it becomes overdue, then monitoring raises an alert.

## Technical Notes
- `GET, PUT /api/retention-settings` requires an administrator with MFA. The `ck_approved` constraint enforces that an enabled setting is complete.
- The retention job runs in batches in the Job Worker, uses the privacy role through the Privacy Operations Module and sends a heartbeat to the monitoring set up in US-068.
- Erase and block actions follow the ledger order and reuse the operations from US-054 and US-055.
- Dates are evaluated in the lending point's time zone (assumption).
- US-067 runs the approved retention rules during a restore, before access opens. The job must be runnable on demand while the installation is closed.

## Tasks
- [ ] Add the RetentionSetting migration with all record classes disabled, and `GET, PUT /api/retention-settings` with Adm+MFA and audit.
- [ ] Build eligibility rules in the Privacy Operations Module for each record class, including holds and each class's starting date.
- [ ] Build the batched, idempotent retention job in the Job Worker, using the privacy role and the existing block and erase operations with LedgerEntry writes.
- [ ] Add inactive-account notice handling through the Notification Module, with a list for manual notice when there is no email.
- [ ] Report run results, partial failures and heartbeats from the Job Worker to monitoring.
- [ ] Add the Web Client retention settings and run-result screen.
- [ ] Add tests for disabled settings, due-date boundaries, holds, partial failure, rerun and on-demand execution.

## Open Questions
- This is too big for 1-3 days. Suggested split: (a) settings, API and screen; (b) job framework, failure reporting and monitoring; (c) rules for reservations, loans and delivery records; (d) inactive accounts and the remaining classes.
- The controller has not approved any period. The PRD proposals are: inactive accounts 24 months with notice; cancelled or unused reservations 3 months; incident-free loans 12 months in active use, then blocked before deletion or anonymisation; delivery logs 90 days; security logs 12 months. Damage and injury periods await review.
- Periods for acknowledgements, audit events, signed documents and generated exports are undecided. The retention of DataRequest records and the ledger also needs a decision. Ledger entries must last at least as long as any backup that needs them.
- The two-step treatment of incident-free loans needs two periods, but RetentionSetting holds one per record class. Assumption: use a separate record class for each step. Confirm this, the length of the blocked period and what counts as true anonymisation.
- The starting event for each class, the definition of an inactive account, the notice lead time and the handling of members without email are not settled.
- Assumption: security log retention is handled by log rotation and backup expiry by backup storage settings (US-067), not by this job.
- Assumption: the job runs daily. The PRD and design set no frequency or overdue threshold.
