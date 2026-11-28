---
id: US-047
title: Return or delete installation data at exit
epic: E07
traces_to: [BR-027, BR-026, BR-023, NFR-002]
depends_on: [US-042, US-046, US-051, US-052]
components: [OpsToolkit, RecordsDataControl, PrimaryDatabase, ObjectStore, BackupAgent, RecoveryLedger, Telemetry, LendingPoint, ExportJob, AuditEvent]
priority: Must
estimate: L
status: Draft
---

# US-047: Return or delete installation data at exit

**As an** operator, **I want** to return or delete an installation's data on the controller's instruction, **so that** exit follows the agreed shutdown terms.

## Acceptance Criteria
- [ ] Given a recorded written instruction to return data, when the operator runs `exit-export` with the installation name, then the export is produced and verified against its manifest, and evidence of its return is recorded outside the installation's database.
- [ ] Given a recorded written deletion instruction, when `exit-delete` runs as a dry run, then it lists the target database, object storage, secrets and backups affected, and changes nothing.
- [ ] Given a matching installation name, a completed dry run, the recorded instruction and explicit confirmation, when `exit-delete` runs, then only that installation's database, objects and secrets are deleted, the expiry of its backups is recorded, and completion evidence with operator, time and results survives the deletion.
- [ ] Given a missing instruction, a mismatched name, no dry run or no confirmation, or a return that was instructed but not verified, when deletion is attempted, then it refuses to run and deletes nothing.
- [ ] Given a failure part way through, when the script stops, then it stops at the first failed step, records what was and was not completed, does not report success and can be safely resumed.
- [ ] Given two installations on shared hosting, when one is exited, then the other's data, credentials, backups and service remain intact.

## Technical Notes
- `OpsToolkit` scripts `exit-export` and `exit-delete`, with runbook. There is no public endpoint.
- Sequence: export and verify, obtain the instruction, return the data, delete the database, objects and secrets, then record backup expiry.
- `LendingPoint.mode = exit` marks the installation during shutdown.
- `exit-export` reuses the US-046 export collector and verification.
- Operator access uses individual accounts, MFA and SSH keys, with access logs and no shared logins. Evidence goes outside the database being deleted and holds no unnecessary personal data. `AuditEvent` records in that database cannot be the only evidence.
- Deletion is subject to legal retention. Backup retention is 30 or 35 days (C-15) and is a required setting.
- Rehearse only on synthetic data.

## Tasks
- [ ] Add shared exit preconditions and external evidence logging in `OpsToolkit`: installation name, recorded written instruction, dry run, confirmation and operator identity.
- [ ] Add `exit-export`, reusing the US-046 collector, with manifest verification and a record of the return.
- [ ] Add the `exit` mode that stops public access, writes and jobs for the installation.
- [ ] Add `exit-delete` for the database, database roles and object versions, with dry run, stop on failure and safe resume.
- [ ] Add secret removal, backup and recovery ledger expiry recording, and removal of the installation's jobs, routing and `Telemetry` checks.
- [ ] Rehearse exit on synthetic data with two installations, test refusal and failure cases, and write the exit runbook.

## Open Questions
- Assumption: the controller's written instruction and the exit evidence are kept in an access-restricted store off the production host. Their format, the way the instruction's authority is checked and how long they are kept are not settled.
- Assumption: data is returned through an agreed encrypted transfer, with the key sent separately. The method, deadline, format beyond CSV or JSON plus photos and proof of receipt depend on the shutdown terms.
- Assumption: `exit` mode closes access and stops writes. The design lists the mode but does not define its behaviour.
- Assumption: backups expire under the approved retention setting and are not deleted early, because the production host may not be able to delete them. The final expiry is checked and recorded later. The same must be settled for recovery ledger entries under object retention, logs, error monitoring data and email provider records.
- Assumption: legal retention may require some data to be kept after exit. What is kept, where, for how long and who can access it needs a controller decision and qualified review.
- Assumption: the shared backup and encryption keys must not be destroyed if other installations use them.
- Assumption: if return and verified deletion cannot both fit in 3 days, split them into (a) exit export and return evidence and (b) deletion, backup expiry and rehearsal.
