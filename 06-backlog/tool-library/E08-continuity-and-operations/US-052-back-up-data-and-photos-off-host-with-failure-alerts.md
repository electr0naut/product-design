---
id: US-052
title: Back up data and photos off-host with failure alerts
epic: E08
traces_to: [BR-024, NFR-008, NFR-012]
depends_on: [US-051]
components: [BackupAgent, OpsToolkit, PrimaryDatabase, ObjectStore, Telemetry]
priority: Must
estimate: M
status: Draft
---

# US-052: Back up data and photos off-host with failure alerts

**As an** operator, **I want** encrypted off-host backups with failure alerts, **so that** recent data and photos can be recovered.

## Acceptance Criteria
- [ ] Given a running installation, when the 12-hour schedule runs, then the database is dumped before its objects are copied. Both are encrypted before upload and stored off the production host, and the result and time are recorded.
- [ ] Given the backup storage and credentials, when they are checked, then stored content is unreadable without the key, the credential is dedicated and cannot delete from the production host where supported, and a second authorised person can reach the keys.
- [ ] Given a database, object, encryption or upload failure, when a backup runs, then it is not counted as good, an alert reaches the operator and backup contact at once, and the previous good backups remain.
- [ ] Given that the schedule does not run or the newest good backup is over 18 hours old, when monitoring checks it, then an escalation is raised from outside the production host.
- [ ] Given no approved retention setting of 30 or 35 days, when backups are configured for real data, then configuration is refused. With a setting, backups expire by that rule.
- [ ] Given a completed synthetic backup, when it is retrieved and decrypted away from the production host, then the database dump and a sample photo pass integrity checks.

## Technical Notes
- `BackupAgent` backs up each installation's `PrimaryDatabase` and `ObjectStore` objects. Client-side encryption happens before upload, preferably to another provider or account.
- Backup runs every 12 hours to support the 24-hour loss limit in NFR-008.
- The `OpsToolkit` `backup` script supports scheduled and manual runs, and the US-051 `upgrade` precondition.
- `Telemetry` receives a dead-man's-switch heartbeat. Its payload carries no personal data.
- A full restore and the check of every referenced object belong to US-053.

## Tasks
- [ ] Add per-installation `BackupAgent` database and object backup with client-side encryption and a manifest.
- [ ] Configure off-host storage, the dedicated restricted credential, key custody and the required retention setting.
- [ ] Add the 12-hour schedule and the `OpsToolkit` `backup` script, and connect it to the `upgrade` precondition.
- [ ] Add immediate failure alerts, the heartbeat and the 18-hour backup-age escalation to both recipients in `Telemetry`.
- [ ] Add failure tests and a retrieval and decryption check with synthetic data.
- [ ] Write the backup, manual run, secondary target and key rotation runbook steps.

## Open Questions
- Backup retention of 30 or 35 days is unresolved (C-15). The controller must approve it before real data.
- The storage provider, backup tool, cost and support for blocking deletion are not selected or quoted.
- Assumption: "photos" means all stored objects, including signed documents, with their application-level encryption kept. Whether short-lived export files are excluded must be settled, because they hold personal data.
- The off-host alert channel and backup contact are not selected. Assumption: this story sets up the minimum route for backup alerts, and US-054 reuses it.
- The design does not say how encryption keys and installation configuration or secrets are recovered if the host is lost. Assumption: they are held separately by the two authorised people.
- Photo upload belongs to US-010, a Should story. Assumption: tests use synthetic objects, so backups do not depend on it.
