---
id: US-053
title: Rehearse a restore that reapplies erasures and blocks
epic: E08
traces_to: [BR-026, BR-024, NFR-008, NFR-013]
depends_on: [US-004, US-032, US-034, US-037, US-038, US-044, US-045, US-049, US-050, US-051, US-052]
components: [OpsToolkit, BackupAgent, RecoveryLedger, Continuity, IdentityAccess, RecordsDataControl, SafetyControl, AllocationEngine, Reminders, JobRunner, EmailGateway, EdgeProxy, PrimaryDatabase, ObjectStore, RecoveryLedgerEntry, LendingPoint, ToolBlock, Member, Account, AuthSession, AuthToken, Reminder, Job, AuditEvent]
priority: Must
estimate: XL
status: Draft
---

# US-053: Rehearse a restore that reapplies erasures and blocks

**As an** operator, **I want** a rehearsed restore that reapplies erasures and blocks, **so that** recovery does not bring back restricted data.

## Acceptance Criteria
- [ ] Given an off-host backup, when `restore` runs, then the installation starts in `restore_hold` with public access, outgoing email and jobs disabled. Every referenced object is checked.
- [ ] Given ledger entries for erasures, restrictions, restriction lifts, objections, access removals and blocks, when they are replayed, including more than once, then they are reapplied in the correct order without duplicate effects, and all sessions and unused tokens are revoked.
- [ ] Given a block release in the ledger, when replay runs, then the tool stays blocked unless a person explicitly confirms that release.
- [ ] Given a missing key, unreachable ledger, failed or unmatched entry or missing referenced object, when restore runs, then it reports the problem and the installation stays in `restore_hold`.
- [ ] Given uncertain reminders, lost events or tools with uncertain location or safety status, when recovery is reconciled, then uncertain reminders are suppressed for manual follow-up, lost events are re-entered from paper and stock is compared. Uncertain tools are held, and reopening needs a named person's approval.
- [ ] Given a full rehearsal with synthetic data, before the pilot and then quarterly, when the backup contact follows the runbook, then the evidence shows the backup age, data lost, elapsed time against one business day, replay results and any failure. A result outside 24 hours of loss or one business day is recorded as failed.

## Technical Notes
- `OpsToolkit` `restore` needs the installation name, a dry run, the recorded written instruction where destructive and confirmation. Evidence is kept outside the database being replaced.
- Restore sets `LendingPoint.mode = restore_hold`. Only coordinator reconciliation and the actions needed for it are allowed. `EdgeProxy`, `ApiService` and `JobRunner` must enforce the hold.
- `RecoveryLedgerEntry` holds identifiers only. Writers come from US-004, US-032, US-034, US-044 and US-045, and check-in and paper-entry blocks reuse the block path.
- Replay uses the owning module services. Only `AllocationEngine` writes allocations and reservation issues.
- Reminders are reconciled with the provider through `EmailGateway.lookup` where possible.
- Paper re-entry and conflicts use US-049 and US-050.

## Tasks
- [ ] Add the `OpsToolkit` `restore` script with retrieval, decryption, preconditions, database and object restore, reference checks and external evidence.
- [ ] Enforce `restore_hold` across `EdgeProxy`, `ApiService` and `JobRunner`, with tests that no email or job runs.
- [ ] Add idempotent, ordered `RecoveryLedger` replay for data, access and block entries, with release confirmation and unmatched-entry handling.
- [ ] Add session and token revocation and reminder reconciliation or suppression.
- [ ] Add the reopen gate with replay and reconciliation checks, named approval and audit.
- [ ] Add a full restore test with ledger replay, missing key, missing object and repeated replay cases.
- [ ] Write the restore runbook, then run and record the pre-pilot rehearsal with the backup contact and set the quarterly repeat.

## Open Questions
- Estimate is XL. Assumption: split into (a) restore, `restore_hold` and integrity checks, (b) ledger replay and revocation and (c) reminder reconciliation, the reopen gate and rehearsal. Keep US-053 until the owner approves new IDs.
- An identifier-only block entry may not be enough to rebuild a lost `ToolBlock`, which needs a reason and applying user. A tool, member or account created after the backup may not exist at all. The ledger or replay design must be extended before this is built. Assumption: until then, unmatched entries keep the installation held.
- The ledger has no action for role or permission reductions (see US-004) or support grant revocation. Assumption: restore revokes all support grants and a coordinator checks roles and permissions before reopening.
- A host lost before a ledger entry ships can lose it. Assumption: operators check paper and fallback-list notes for blocks. No equivalent fallback is defined for restrictions, objections or access removal.
- How do coordinators sign in and reach the installation while public access is closed and sessions are revoked? The design also allows volunteers to enter paper events, but `restore_hold` names only coordinator reconciliation.
- How does a person confirm a release or hold a tool with uncertain status during `restore_hold`? Who is the named reopening approver?
- US-045 asks whether scheduled retention deletions need ledger entries. If not, retention processing must run again before reopening; this needs privacy review.
- How long are ledger entries kept? Assumption: at least as long as any backup that could restore the affected data, subject to controller approval.
- Which business-day calendar measures the recovery target?
