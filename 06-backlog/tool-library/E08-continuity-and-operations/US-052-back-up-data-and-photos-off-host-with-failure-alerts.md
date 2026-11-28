---
id: US-052
title: Back up data and photos off-host with failure alerts
epic: E08
traces_to: [BR-024, NFR-008, NFR-012]
depends_on: [US-007, US-010, US-038, US-051]
components: [BackupAgent, OpsToolkit, PrimaryDatabase, ObjectStore, Telemetry, backup, upgrade]
creates: [BackupAgent, backup]
priority: Must
estimate: L
status: Draft
---

# US-052: Back up data and photos off-host with failure alerts

**As an** operator, **I want** encrypted off-host backups with failure alerts, **so that** recent data and photos can be recovered.

## Acceptance Criteria
- [ ] Given a running installation, when the 12-hour schedule or a manual `backup` run starts, then its database and objects, including photos, are backed up, with the database dump taken before the object copy. The data is encrypted before upload and stored away from the production host.
- [ ] Given a completed backup, when it is verified, then it can be decrypted with the managed keys, every object referenced by the database dump is present and the result and time are recorded. Only a verified backup counts as the newest good backup.
- [ ] Given a dump, object copy, encryption, upload or verification step fails, when the run ends, then it is marked failed, the previous good backup is kept and an alert reaches the operator and backup contact at once through a channel independent of the app.
- [ ] Given backups silently stop running, when the expected heartbeat is missing, then an off-host monitor raises an alert. If the newest good backup is more than 18 hours old, the alert is escalated.
- [ ] Given no approved backup retention value, when backups are configured for an installation with real data, then configuration fails. Once set, backups are kept and expired according to that value.
- [ ] Given the backup storage and key setup, when it is checked, then it uses dedicated credentials that cannot delete backups from the production host where the provider supports this, and a second authorised person can recover the keys.

## Technical Notes
- `BackupAgent` is introduced here as a shared service, with the `OpsToolkit` `backup` script. It covers each installation's `PrimaryDatabase` and `ObjectStore`, with client-side encryption.
- `Telemetry` supplies the job heartbeat and alerts. Alerts and logs carry no personal data or secrets.
- `upgrade` calls `backup` before database migrations and stops if it fails.
- The design aims to keep data loss within 24 hours (NFR-008). The 12-hour schedule leaves room for one failed run.
- Failed runs get a bounded retry, and a manual run is documented. The restore itself is covered by US-053.

## Tasks
- [ ] Build `BackupAgent` and the `backup` script for encrypted database dumps followed by object copies to off-host storage, per installation.
- [ ] Add backup verification, including decryption and referenced-object checks, and record the newest good backup.
- [ ] Add the required retention setting and expiry handling.
- [ ] Set up dedicated storage credentials and key custody, including second-person recovery, in `OpsToolkit`.
- [ ] Connect failure, heartbeat and 18-hour age alerts to `Telemetry` and both recipients, and test each by forcing the failure.
- [ ] Connect `upgrade` to require a successful `backup` before migrations, and write the backup runbook with manual run and optional secondary target steps.

## Open Questions
- Backup retention of 30 or 35 days (C-15) is undecided. It must be set by the controller before Gate B. No value is assumed.
- No backup storage or monitoring provider is selected. Terms, data location, transfers, cost and support for preventing deletion must be checked.
- `Telemetry` is created by US-038 in the current backlog, so backups depend on late reminder work. Assumption: the alerting part of `Telemetry` should be built early, and its creating story may need to change. A tested restore is needed before real data (Gate B).
- This story depends on US-010, a Should story, only because it creates `ObjectStore` (see US-051).
- Assumption: configuration, secrets and the recovery ledger are not part of this data backup. Secrets are recovered through the key custody process, and the ledger is already off-host. The runbook must confirm how installation configuration is rebuilt.
- Assumption: "immediately" for a failure alert means as soon as the run reports failure. The design sets no delay limit or heartbeat grace period.
