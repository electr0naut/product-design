---
id: US-047
title: Return or delete an installation's data on instruction
epic: E07
traces_to: [BR-027, BR-026, BR-023]
depends_on: [US-003, US-007, US-010, US-046, US-051, US-052]
components: [OpsToolkit, exit-export, exit-delete, RecordsDataControl, JobRunner, PrimaryDatabase, ObjectStore, BackupAgent, RecoveryLedger, LendingPoint, ExportJob, Job, AuditEvent]
creates: [exit-export, exit-delete]
priority: Must
estimate: L
status: Draft
---

# US-047: Return or delete an installation's data on instruction

**As an** operator, **I want** to return or delete an installation's data on the controller's instruction, **so that** exit follows the agreed shutdown terms.

## Acceptance Criteria
- [ ] Given the controller's recorded written instruction to return data, when the operator runs `exit-export` with the installation name and confirmation, then a verified export is produced for return, and evidence records the instruction, scope, hashes, operator and time outside the installation's database.
- [ ] Given a deletion instruction, when the operator runs `exit-delete` as a dry run, then it lists the database, objects, secrets and backups affected and changes nothing.
- [ ] Given a verified return where one was instructed, no unresolved legal retention requirement and explicit confirmation, when `exit-delete` runs, then the installation's access and jobs stop, its database, objects and secrets are deleted, and external evidence records each result and when remaining backups expire.
- [ ] Given a missing instruction, a wrong installation name, an unverified required export or a recorded retention requirement without a decision, when deletion is attempted, then the script refuses and deletes nothing.
- [ ] Given a failure partway through, when the script stops, then it reports completed and remaining steps, does not report the exit as complete, and can be safely rerun.
- [ ] Given two installations, when one is exported and deleted, then the other's database, objects, secrets, backups and service are unchanged.

## Technical Notes
- `exit-export` and `exit-delete` are `OpsToolkit` scripts with no public endpoint. `exit-export` uses the `RecordsDataControl` installation export from US-046.
- Order: export and verify, obtain the instruction, return the data, delete the database, objects and secrets, then record backup expiry.
- Set `LendingPoint.mode = exit` before deletion. Stop `JobRunner` and outgoing email and close access.
- Destructive steps need the installation name, a dry run, the recorded instruction and confirmation. Stop at the first failure.
- Operator access uses individual accounts with MFA and is logged. `AuditEvent` entries with `actor_kind: operator` are deleted with the database, so completion evidence must be external and contain no member data.
- Use synthetic data for rehearsals.

## Tasks
- [ ] Add the `exit-export` command in `OpsToolkit` using `RecordsDataControl`, with instruction checks, verification, external evidence and `AuditEvent`.
- [ ] Add the `exit-delete` dry run and preflight checks in `OpsToolkit` for installation name, instruction, export verification and retention requirements.
- [ ] Add `LendingPoint.mode = exit` handling and the shutdown of access, `JobRunner` and queued `Job` work.
- [ ] Add resumable deletion of the `PrimaryDatabase` database, `ObjectStore` contents and installation secrets, with step evidence.
- [ ] Record `BackupAgent` backup expiry and apply the approved handling of `RecoveryLedger` entries.
- [ ] Add two-installation rehearsal, refusal, partial failure and rerun tests for `exit-export` and `exit-delete`.
- [ ] Write the exit runbook for `OpsToolkit`, covering data return, evidence, backup expiry and the backup contact.

## Open Questions
- Assumption: US-051 creates the per-installation setup and secrets, and US-052 creates `BackupAgent` and backups, so both must be finished first. The current E08 story files declare no `creates`; confirm these dependencies when E08 is regenerated.
- The shutdown terms are not settled: how data is returned, the deadline, who may issue and verify the instruction, and how it is recorded. They are needed in the pilot agreement before Gate D.
- US-046 may export less than the controller requires at exit, including signed documents and audit records. Assumption: deletion does not proceed until the controller confirms the returned scope is sufficient.
- The 24-hour export expiry may be too short for handover. Assumption: the operator reruns `exit-export` if needed before deletion.
- What legal retention requires keeping, where it is held and who deletes it later are not settled. Assumption: deletion is refused until this is decided.
- Handling of backups, logs, `RecoveryLedger` entries (which may be under object retention) and email provider records is not settled. Assumption: each expires under its approved rule, and the evidence records the expected dates without claiming immediate deletion.
- Where external exit evidence is stored and for how long is not settled. Assumption: restricted operator storage outside the installation.
- `ObjectStore` comes from Should story US-010. See the note in US-043 if it is cut.
