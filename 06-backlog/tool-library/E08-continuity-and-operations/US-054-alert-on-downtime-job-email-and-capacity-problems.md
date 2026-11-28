---
id: US-054
title: Alert on downtime, job, email and capacity problems
epic: E08
traces_to: [BR-032, NFR-007, NFR-012, NFR-015]
depends_on: [US-002, US-004, US-007, US-022, US-037, US-038, US-039, US-043, US-045, US-051, US-052]
components: [Telemetry, ApiService, EdgeProxy, JobRunner, EmailGateway, Reminders, RecordsDataControl, RecoveryLedger, BackupAgent, PrimaryDatabase, OpsToolkit, GET /health, Job, Reminder, ProviderEvent, ExportJob, DataRequest]
creates: []
priority: Must
estimate: L
status: Draft
---

# US-054: Alert on downtime, job, email and capacity problems

**As an** operator, **I want** alerts for downtime, job, email and capacity problems, **so that** I can act within the agreed support process.

## Acceptance Criteria
- [ ] Given an installation, when an off-host check of `GET /health` fails or its TLS certificate nears expiry, then the operator and backup contact are alerted through a channel independent of the app. Check results allow monthly availability to be reported against the 99.0% internal objective.
- [ ] Given the scheduler or worker stops, when its heartbeat is missing, then an alert is raised. Alerts are also raised for dead jobs, an old queued job, ledger entries unshipped after 5 minutes and a failed export or erasure.
- [ ] Given an eligible reminder not accepted 30 minutes after its schedule, or a bounce rate or email failure above its configured threshold, when it is evaluated, then an alert is raised with record references only, so action can be taken within the 1-hour reminder target.
- [ ] Given error rate, latency, disk, memory, database connections or backup age passes its configured threshold, when it is detected, then an alert names the installation and the problem and links to the matching runbook step. Security and data incidents are classed as SEV1.
- [ ] Given errors, logs, metrics or alerts containing request data, when they leave the host, then they contain no request bodies, cookies, authorisation headers, query strings, email addresses, contact data, tokens, tool codes or reminder links.
- [ ] Given the monitoring or error service is unavailable, when the app is in use, then lending continues unaffected and local structured logs are still written.

## Technical Notes
- This story extends `Telemetry` (introduced in US-038) with an external uptime monitor and heartbeats. It uses `GET /health` from `ApiService`.
- Signals come from `JobRunner` (`Job`), `Reminders` and `EmailGateway` (`Reminder`, `ProviderEvent`), `RecordsDataControl` (`ExportJob`, `DataRequest`), `RecoveryLedger` shipping, `BackupAgent` and `PrimaryDatabase`. `EdgeProxy` logs follow the same scrubbing rules.
- Logs are structured JSON with request ID, installation, route template, status, duration and opaque account ID. Access is restricted and logs are rotated.
- `OpsToolkit` holds alert configuration and runbook links. Backup failure and 18-hour age alerts are built in US-052 and only checked here.
- These alerts do not promise 24/7 cover. Support information shown to users and incident guides are in US-059.

## Tasks
- [ ] Set up external uptime and TLS-expiry checks and heartbeats in `Telemetry`, with alerts to the operator and backup contact.
- [ ] Add job, ledger lag, export and erasure failure alerts.
- [ ] Add late reminder, bounce and email failure alerts from `Reminders` and `EmailGateway`.
- [ ] Add error rate, latency and capacity alerts for disk, memory and `PrimaryDatabase` connections.
- [ ] Apply log and telemetry scrubbing in `ApiService`, `JobRunner` and `EdgeProxy`, with tests that use canary personal data and tokens, and configure rotation, access and retention.
- [ ] Add monthly availability reporting and tests showing that a monitor outage does not affect lending.
- [ ] Add SEV levels and a runbook link to each alert in `OpsToolkit`, force each alert in staging and record that both recipients got it.

## Open Questions
- Thresholds for 5xx rate, latency, oldest queued job, bounce rate, disk, memory, database connections, TLS-expiry warning and uptime check frequency are not set. Assumption: they are configurable and agreed before launch.
- No monitoring provider or alert channel is selected. Data location, transfers and cost must be checked.
- The NFR-015 response targets (SEV1: response within 1 hour and containment within 4 hours in supported hours; SEV2: 1 and 3 business days) are internal and depend on staffing and agreement. Cover hours, the support owner and the backup contact are not named. Assumption: alerts support these targets but the system does not track response times.
- Assumption: availability is measured from the external check. The design does not say how planned maintenance or monitor gaps count.
- Proposed log retention (12 months for security logs and 90 days for reminder delivery logs) needs controller approval. Reminder measures must be captured before expiry (US-065).
- US-043 and US-045 may be delivered partly as operator procedures. Assumption: failed exports and erasures still produce a signal that `Telemetry` can read.
