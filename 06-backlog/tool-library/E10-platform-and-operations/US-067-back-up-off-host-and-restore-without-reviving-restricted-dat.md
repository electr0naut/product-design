---
id: US-067
title: Back up off-host and restore without reviving restricted data
epic: E10
traces_to: [NFR-008, NFR-009, NFR-004]
depends_on: [US-001, US-002, US-004, US-034, US-041, US-042, US-053, US-054, US-055, US-056, US-064, US-065, US-068]
components: [Operations Toolkit, Backup Store, Restore Ledger Store, LedgerEntry, PostgreSQL Database, Object Store, API Application, Job Worker, Job, Edge Proxy, Session, AccountToken, UserAccount, AuditEvent, privacy role, retention job, RetentionSetting, ReminderDelivery, ProviderEvent, /api/webhooks/email, SafetyReport, /api/backdated-entries, /api/conflicts]
creates: [Backup Store]
priority: Must
estimate: XL
status: Draft
---

# US-067: Back up off-host and restore without reviving restricted data

**As a** service operator, **I want** encrypted off-host backups and a scripted restore that reapplies erasures and blocks, **so that** recovery does not revive restricted data.

## Acceptance Criteria
- [ ] Given a running installation, when the scheduled backup runs every 12 hours, then the database and any live files that need backup are encrypted before upload to the Backup Store, which is separate from the production host. The host credential can only upload, restore keys are kept off the host, and the verified result is reported to monitoring. Copies expire after the approved 30 or 35 days, without storage versioning extending that period.
- [ ] Given a backup that fails to encrypt, upload or verify, when the run ends, then it is not recorded as a verified copy, no unencrypted copy is uploaded and the failure raises an alert. An alert is also raised when the newest verified copy is older than 18 hours.
- [ ] Given a backup taken before later erasures, restrictions, blocks, lifts, access revocations and safety blocks, when the scripted restore runs, then the target starts in `restore_closed` mode with user traffic, webhooks and workers disabled. All sessions and account tokens are revoked, the ledger is verified and replayed in sequence, access changes are reconciled against the administrator's current list, approved retention rules run, and no replay releases a safety block.
- [ ] Given a ledger that is unavailable, has a sequence gap, cannot be verified as complete or fails to replay, or an invariant check that fails, when the restore runs, then the installation stays closed to users, sending stays paused and the failure is reported and alerted.
- [ ] Given reminders that may have been sent after the backup was taken, including ones created after it, when they are reconciled against provider records before workers resume, then any reminder whose sending cannot be ruled out is marked `suppressed` or `unknown`, listed for manual follow-up and not sent again.
- [ ] Given a restore that has passed replay and invariant checks, when the backup technical contact performs the documented rehearsal without developer help, then at most 24 hours of data is lost, recovery completes within 1 business day, and only restricted volunteer access opens at first. Affected tools stay on paper safety hold, and lending resumes only after newer safety reports and blocks are entered and conflict checks pass.

## Technical Notes
- Operations Toolkit (created by US-068): `pg_dump` for each database, public-key encryption (for example `age`) before upload, a separate restore credential, and the restore sequence in design §6.
- Backup Store is S3-compatible and on a separate host and account. Backups use the installation's separate backup database role.
- Restore Ledger Store and `LedgerEntry` come from US-004 and US-054. Ledger entries hold no direct identifiers and are kept at least as long as any recoverable backup that needs them.
- Replay of erasures and redactions uses Privacy Operations code and the privacy role (US-055). Retention uses the retention job and `RetentionSetting` (US-056).
- Reminder reconciliation uses `ReminderDelivery`, `ProviderEvent` and provider records. Webhooks missed during the restore, sent to `/api/webhooks/email`, need replay or manual reconciliation.
- Newer safety reports and conflicts are reconciled through `/api/backdated-entries` and `/api/conflicts`.
- Backups and restore use US-068's alerts and heartbeats.

## Tasks
- [ ] Script encrypted PostgreSQL Database and file backups from the Operations Toolkit to the Backup Store, with the backup role, upload-only credential, verification and heartbeat.
- [ ] Configure Backup Store retention and the 12-hour schedule, and check the age of the newest verified copy.
- [ ] Add `restore_closed` mode to the API Application, Edge Proxy and Job Worker, then script the database and file restore with revocation of every `Session` and `AccountToken`.
- [ ] Script Restore Ledger Store retrieval, sequence checks and ordered replay of every `LedgerEntry` action, with administrator-list reconciliation of `UserAccount` access.
- [ ] Add the retention run and fail-closed invariant checks to the Operations Toolkit restore, recording the outcome in `AuditEvent` without personal data.
- [ ] Reconcile `ReminderDelivery`, `Job` and `ProviderEvent` before workers resume, and list suppressed or unknown reminders.
- [ ] Add the staged reopening step: restricted volunteer access, paper safety hold, then lending after safety entry and conflict checks.
- [ ] Add automated restore-ledger tests and an Operations Toolkit rehearsal runbook for the pre-pilot and quarterly restore tests.

## Open Questions
- This is XL. Split it into: (a) encrypted off-host backups, retention and verification, which needs only the foundation and US-068 and should be built early; (b) closed restore with ledger replay, retention and invariant checks; (c) reminder reconciliation, staged reopening and the rehearsal. As one story, its dependencies would delay backups until late in the build, against the PRD's advice to start them early.
- US-004 and US-054 both list `LedgerEntry` and the Restore Ledger Store under `creates`. Assumption: US-004 creates them and US-054 extends them. The backlog needs correcting, and this story creates neither.
- US-014 and US-053 both list the Object Store under `creates`. This needs correcting too.
- Assumption: US-068 creates the Operations Toolkit, because US-056 depends on US-068 and this story depends on US-056.
- Retention of 30 or 35 days is not decided. It must be chosen before real data is used.
- The 12-hour schedule and 18-hour age alert are design proposals.
- Photos come from Should story US-014, so this Must story does not depend on it. Assumption: if US-014 is built, it adds live photos to encrypted backups or a protected replica, with the approved deletion period. It is also unsettled whether generated export files are backed up. Assumption: they are not, because they expire.
- The design does not define how restricted volunteer access is enforced, or how paper safety holds are tracked for each tool. Assumption: lending stays disabled for the whole installation until the operator confirms reconciliation and conflict checks.
- The form of the administrator's current access list is not defined.
- Provider records for reminder reconciliation depend on the email provider, which has not been chosen.
- The backup technical contact, restore key custody, hosting and storage providers are not named. The rehearsal needs them.
