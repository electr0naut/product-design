---
id: US-053
title: Rehearse a restore that reapplies erasures and blocks
epic: E08
traces_to: [BR-026, BR-024, NFR-008, NFR-013]
depends_on: [US-002, US-004, US-007, US-010, US-017, US-018, US-022, US-025, US-032, US-034, US-037, US-039, US-044, US-045, US-049, US-050, US-051, US-052]
components: [restore, OpsToolkit, BackupAgent, RecoveryLedger, Continuity, IdentityAccess, MemberPrivacy, RecordsDataControl, SafetyControl, AllocationEngine, Reminders, JobRunner, EmailGateway, EdgeProxy, ApiService, PrimaryDatabase, ObjectStore, rights-erase, POST /reconciliations, LendingPoint, Member, Account, AuthSession, AuthToken, ToolBlock, ReservationIssue, Allocation, Reminder, Job, AuditEvent]
creates: [restore]
priority: Must
estimate: XL
status: Draft
---

# US-053: Rehearse a restore that reapplies erasures and blocks

**As an** operator, **I want** a rehearsed restore that reapplies erasures and blocks, **so that** recovery does not bring back restricted data.

## Acceptance Criteria
- [ ] Given a chosen encrypted backup, when the operator runs `restore` with the installation name, recorded instruction and confirmation after a dry run, then the database and objects are restored in `restore_hold` mode. Public access is closed, outgoing email and normal jobs are disabled, only coordinator reconciliation and the actions it needs are allowed, and every referenced object is checked.
- [ ] Given recovery ledger entries newer than the backup, when they are replayed, then erasures, restrictions, restriction lifts, objections, access removals and blocks are reapplied through their owning modules, and replaying them again has the same result. Affected reservations are flagged.
- [ ] Given a block release in the ledger, when it is replayed, then the tool stays blocked until a named person confirms the release.
- [ ] Given the replayed installation, when recovery continues, then all sessions and unused tokens are revoked, reminders are reconciled with the provider where possible, uncertain ones are suppressed for manual follow-up, lost events are re-entered from paper and physical stock is compared. Any tool with uncertain location or safety status is held.
- [ ] Given a failed or incomplete step, such as an unreadable ledger, a missing key, a missing object, a failed erasure or unfinished reconciliation, when someone tries to reopen the service, then it stays in `restore_hold` with the reason shown. It reopens only after every required step passes and a named person approves.
- [ ] Given a rehearsal before the pilot and then each quarter, when it is run from the runbook with synthetic data by following documented steps, including by the backup contact, then evidence records the backup age (data loss window), elapsed time against the one-business-day target, checks performed, failures and follow-up actions.

## Technical Notes
- This story introduces the `OpsToolkit` `restore` script and enforces the `LendingPoint.mode = restore_hold` rules in `ApiService`, `JobRunner`, `EdgeProxy` and `EmailGateway`.
- `BackupAgent` supplies and decrypts backups. `RecoveryLedger` entries contain identifiers only.
- Replay uses `RecordsDataControl`, `MemberPrivacy` and `rights-erase` for rights actions, `IdentityAccess` for access removal (`Account`, `AuthSession`, `AuthToken`) and `SafetyControl` with `AllocationEngine` for blocks (`ToolBlock`, `ReservationIssue`, `Allocation`).
- `Reminders` handles uncertain `Reminder` items. Queued `Job` rows must not run before they are checked.
- `Continuity` handles paper re-entry and reconciliation, using `POST /reconciliations`.
- Restore evidence is kept outside the database being restored. Recovery actions are audited with actor kind `operator` in `AuditEvent`.

## Tasks
- [ ] Write `restore` with safeguards, dry run, `BackupAgent` retrieval and decryption, database-then-object checks and evidence output.
- [ ] Enforce `restore_hold` in `ApiService`, `JobRunner`, `EmailGateway` and `EdgeProxy`, with tests that no email, job or public request gets through.
- [ ] Add idempotent ledger replay for erasures, restrictions, restriction lifts and objections through `RecordsDataControl` and `rights-erase`.
- [ ] Add replay for access removals and blocks, with confirmation before any release, and revoke all sessions and unused tokens.
- [ ] Add reminder reconciliation and suppression in `Reminders`.
- [ ] Add the reopening checklist with `Continuity` reconciliation, held tools, stock comparison and named approval.
- [ ] Add automated synthetic restore tests covering ledger replay, a missing key and missing objects.
- [ ] Write the restore runbook, hold the pre-pilot rehearsal with the backup contact and record the quarterly schedule.

## Open Questions
- Estimate is XL. Suggested split, each part needing its own story ID in the PRD story map: (a) `restore` and `restore_hold`; (b) ledger replay; (c) reminder, paper and stock reconciliation with reopening approval; (d) the runbook and rehearsal.
- Gate B requires a tested restore before real data, but this story depends on many later features. Assumption: a basic restore is rehearsed for Gate B, and the full replay and reconciliation rehearsal is complete before launch and Gate C. The owner and Engineering Lead must confirm this.
- The ledger has a lag: a host lost before shipping may lose entries. This remains an accepted risk only if the owner agrees. The runbook also needs a paper or fallback-list note for each new block.
- The ledger does not cover eligibility withdrawals, corrections, role or permission changes, or MFA resets made after the backup. Assumption: the runbook requires manual review of these before reopening. The Engineering Lead should decide whether any need ledger entries.
- The design does not say who the "named person" is for release confirmation or reopening. Assumption: release confirmation needs someone allowed to release blocks, and the controller or site names who approves reopening.
- The design does not say how stock comparison, held tools or reopening approval are recorded. Assumption: held tools are blocked through the normal block flow, and the rest is recorded in the restore evidence. No new entity or endpoint is added.
- The time that counts as one business day, and when the recovery clock starts, are not defined.
- This story depends on US-010 only for `ObjectStore` (see US-051).
