---
id: US-054
title: Alert on downtime, job, email and capacity problems
epic: E08
traces_to: [BR-032, NFR-007, NFR-012, NFR-015]
depends_on: [US-004, US-032, US-038, US-043, US-045, US-051, US-052]
components: [Telemetry, ApiService, EdgeProxy, JobRunner, EmailGateway, Reminders, RecordsDataControl, RecoveryLedger, BackupAgent, PrimaryDatabase, OpsToolkit, "GET /health", Job, Reminder, ProviderEvent, ExportJob, DataRequest, RecoveryLedgerEntry]
priority: Must
estimate: L
status: Draft
---

# US-054: Alert on downtime, job, email and capacity problems

**As an** operator, **I want** alerts for downtime, job, email and capacity problems, **so that** I can act within the agreed support process.

## Acceptance Criteria
- [ ] Given an installation that is down or has a TLS certificate near expiry, when the off-host monitor checks it, then the operator and backup contact are alerted through a channel independent of the app.
- [ ] Given a stopped scheduler or worker, an old queued job or a dead job, when the heartbeat or threshold is missed, then an alert identifies the installation and problem. Silence from a stopped process also raises one.
- [ ] Given a reminder not accepted 30 minutes after its schedule, a high bounce rate, a ledger entry unshipped after 5 minutes or a failed export or erasure, when it is detected, then an alert is raised.
- [ ] Given 5xx rate, latency, disk, memory, database connections or backup age past its configured threshold, when monitoring evaluates it, then an alert links to the runbook step and agreed severity guidance.
- [ ] Given errors containing email addresses, tokens, query strings, headers or request bodies, when logs and telemetry are produced, then that data is removed before it leaves the host. If the monitoring service is unavailable, lending continues and local logs remain.
- [ ] Given uptime check results for a month, when the operator reviews them, then availability can be reported against the 99.0% internal objective, with gaps in monitoring data shown and no 24/7 promise.

## Technical Notes
- `Telemetry` covers external uptime and TLS checks on `GET /health`, dead-man's-switch heartbeats, errors, metrics and structured logs.
- Logs hold request ID, installation, route template, status, duration and opaque account ID. `EdgeProxy` logs follow the same rules. Access is restricted and logs rotate.
- Proposed retention is 12 months for security logs and 90 days for reminder delivery logs. The controller must approve the periods.
- Reuse the reminder, dead-job, heartbeat and bounce signals from US-038, the ledger lag signals from the ledger writers and the backup alerts from US-052.
- NFR-015 in supported hours: SEV1 response within 1 h with containment or workaround within 4 h; SEV2 response within 1 business day with workaround within 3. Security and data incidents are SEV1. Support contacts and publication belong to E09.

## Tasks
- [ ] Add external uptime and TLS checks and independent alert routing to both recipients, with checks added through `OpsToolkit` provisioning.
- [ ] Add scheduler and worker heartbeats and queued and dead job alerts for `JobRunner`.
- [ ] Connect late reminder, bounce, ledger lag, export, erasure and backup signals to alert rules.
- [ ] Add 5xx, latency, disk, memory and database connection metrics with configurable thresholds.
- [ ] Add structured logging and error monitoring with on-host scrubbing, rotation and restricted access for `ApiService`, `JobRunner` and `EdgeProxy`, with scrubbing tests.
- [ ] Write alert runbooks with severity and escalation steps, including email failure and security or data breach.
- [ ] Trigger each alert in staging with synthetic data, check delivery and monitor-outage behaviour, and record the results.

## Open Questions
- The monitoring and error services, alert channel, costs and data location are not selected.
- The thresholds for TLS expiry, 5xx rate, latency, queued job age, bounce rate, disk, memory and database connections are unset. Assumption: they are configuration agreed before the pilot.
- Support hours, support owner, backup contact, severity definitions and out-of-hours handling need staffing and agreement. NFR-015 times are internal targets.
- Assumption: US-038 delivers the reminder signals and this story owns recipients, routing and live delivery checks.
- This story depends on US-045, which is estimated XL. Assumption: if that delays monitoring, the backlog owner may move the erasure alert wiring into US-045 and approve removal of the dependency.
- Does monthly availability exclude planned maintenance? The documents do not say.
- If this does not fit 3 days after provider selection, split application logging and error monitoring from uptime and alert routing.
