---
id: US-068
title: Alert on failures without exposing personal data
epic: E10
traces_to: [NFR-010, NFR-011, NFR-006]
depends_on: [US-002, US-004, US-041, US-042]
components: [Operations Toolkit, /api/health, Platform API, API Application, Edge Proxy, Job Worker, Job, PostgreSQL Database, Notification Module, ReminderDelivery, ProviderEvent, /api/reminders/problems, LedgerEntry, Restore Ledger Store]
creates: [Operations Toolkit, /api/health]
priority: Must
estimate: XL
status: Draft
---

# US-068: Alert on failures without exposing personal data

**As a** service operator, **I want** alerts for downtime, errors, failed jobs, bounces and capacity without personal data, **so that** I can detect failures.

## Acceptance Criteria
- [ ] Given an external check of `/api/health` every minute, when two checks fail, then the operator is alerted. The endpoint needs no sign-in and returns no personal data.
- [ ] Given a running API Application, when more than 5% of requests fail over 5 minutes with at least 10 requests, or a new unhandled exception type occurs, then the operator is alerted. The error event contains only allow-listed fields, with no request bodies, cookies, headers, query strings, local variables or user identity.
- [ ] Given the monitored scheduled work, when the 5-minute scheduler heartbeat is absent for 15 minutes, a reminder sweep fails or is missed, or a backup, restore test or retention signal reports a failed, partial or overdue run, then a monitor outside the production host raises an alert, even if the Job Worker is not running at all.
- [ ] Given reminder and ledger records, when the oldest due reminder is over 45 minutes old, any reminder is `unknown`, acceptance is below 95%, bounce volume is unusual or a `LedgerEntry` is not stored off-host within 5 minutes, then the operator is alerted without recipient details. Each permanent bounce also stays visible through `/api/reminders/problems`.
- [ ] Given host and database capacity checks, when disk use or database connections exceed 75%, or memory pressure is sustained, then the operator is alerted.
- [ ] Given the monitoring or error service is unavailable, when a user performs an action, then the action is not blocked or failed by monitoring. Error events are sent asynchronously and dropped on failure, and local logs are kept with only request ID, route template, status and duration for requests.

## Technical Notes
- The Operations Toolkit holds the monitoring checks and their configuration.
- `/api/health` is in the Platform API.
- External uptime and heartbeat monitoring uses secret heartbeat URLs or tokens. Error monitoring uses a project ingest key. Both must be outside source code.
- The Job Worker sends scheduler and reminder-sweep heartbeats.
- This story defines the signals and alert rules for backup, restore test and retention. US-067 and US-056 send them. Test these rules here with simulated signals.
- Bounce and acceptance data come from `ReminderDelivery` and `ProviderEvent` (US-041, US-042). Off-host ledger status comes from `LedgerEntry.stored_off_host_at` (US-004).
- Logs are structured JSON with rotation. The 99.0% monthly objective in NFR-010 is internal. It is not an SLA and the design does not show it will be met.

## Tasks
- [ ] Create the Operations Toolkit monitoring configuration, add `/api/health` to the API Application and set up the external uptime check through the Edge Proxy.
- [ ] Add allow-listed, asynchronous error tracking to the API Application and Job Worker, with error-rate and new-exception alerts and tests that personal data is removed.
- [ ] Restrict API Application and Edge Proxy logs to allowed fields, with rotation.
- [ ] Add scheduler and reminder-sweep heartbeats to the Job Worker, and external heartbeat rules for backup, restore test and retention in the Operations Toolkit.
- [ ] Add Operations Toolkit checks over `ReminderDelivery` and `ProviderEvent` for late, unknown, acceptance and bounce alerts.
- [ ] Add the check for `LedgerEntry` records not yet in the Restore Ledger Store.
- [ ] Add Operations Toolkit checks for disk, PostgreSQL Database connections and memory.
- [ ] Add failure tests for monitoring outages and a stopped Job Worker.

## Open Questions
- This is XL. Split it into: (a) health, uptime, error tracking and safe logging; (b) heartbeats and capacity alerts; (c) reminder, bounce and ledger alerts. Part (a), and the scheduler and capacity checks in (b), can start early. They do not need US-004, US-041 or US-042.
- Assumption: this story creates the Operations Toolkit. US-056 and US-025 already depend on it, and US-067 comes later in dependency order.
- The alert thresholds are design proposals.
- "Unusual" bounce volume, "sustained" memory pressure and a "new" exception type are not defined. The reminder acceptance window and minimum sample size are also not defined. All need values before the alerts are built.
- The overdue limits for retention runs and restore tests are not set. Assumption: they follow each job's configured schedule, with quarterly restore tests.
- The monitoring providers, alert channel, operator contact and urgent-session contact are not chosen or named. They must be before the pilot.
- Log retention periods, and whether source IP security logs are kept, need an approved purpose and period.
