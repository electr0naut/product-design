---
id: US-065
title: Report reminder outcome measures and the need for manual follow-up
epic: E10
traces_to: [BR-028, NFR-009]
depends_on: [US-002, US-007, US-022, US-037, US-038, US-062, US-066]
components: [PilotEvidence, OpsToolkit, pilot-metrics, JobRunner, Job, Reminder, ProviderEvent, FollowUp, PrimaryDatabase]
creates: []
priority: Must
estimate: M
status: Draft
---

# US-065: Report reminder outcome measures and the need for manual follow-up

**As a** product owner, **I want** reminder outcome measures, **so that** I can check the reminder targets and the need for manual follow-up.

## Acceptance Criteria
- [ ] Given eligible due reminders in a period, when measures run, then they show the share accepted by the provider (target at least 95%) and the share accepted within 1 h of schedule, each with counts. Acceptance is never labelled as delivery.
- [ ] Given reminder, provider event and job records, when measures run, then they report duplicates (target none), bounces and job failures. Repeated webhooks do not inflate counts, and a reminder accepted and later bounced or delivered still counts as accepted.
- [ ] Given failed, bounced, unknown or unreachable reminders, when follow-up need is reported, then each is counted separately, with how many have a linked manual follow-up and how many do not. Suppressed reminders are shown separately.
- [ ] Given reminder logs that will expire, when the scheduled snapshot job runs, then it saves aggregate results to `PilotEvidence` before expiry. A rerun does not double count, and the snapshot holds no address, member reference or message content.
- [ ] Given a failed or missed snapshot, records already purged or no eligible reminders, when results are shown, then they are marked "incomplete" or "not measurable" as appropriate, and nothing is reconstructed or estimated. A failed snapshot job stays visible as failed.

## Technical Notes
- Extends `pilot-metrics` and uses the `PilotEvidence` entity (`metric_snapshot`).
- `JobRunner` runs snapshots through an idempotent `Job` handler with a unique dedupe key.
- Reads `Reminder` (`type`, `status`, `scheduled_for`, `accepted_at`, `failure_code`), `ProviderEvent`, `Job` and `FollowUp` from `PrimaryDatabase`.
- `FollowUp.reminder_id` is set to null when the reminder expires, so linked follow-up counts must be captured first.
- Alerts for late reminders, bounces and job failures are operations work and are not rebuilt here.

## Tasks
- [ ] Add acceptance and within-1-h queries over `Reminder` to `pilot-metrics`.
- [ ] Add duplicate, bounce and job failure queries to `PilotEvidence` using `ProviderEvent` and `Job`.
- [ ] Add manual follow-up coverage queries to `PilotEvidence` using `FollowUp` and `Reminder`.
- [ ] Add an idempotent aggregate snapshot handler in `JobRunner` that writes to `PilotEvidence` and records incomplete periods.
- [ ] Add period reporting in the `pilot-metrics` script in `OpsToolkit` that uses snapshots once source logs expire.
- [ ] Add synthetic-data tests for `JobRunner` and `pilot-metrics` covering status changes, repeated events, reruns, expiry and empty periods.

## Open Questions
- "Eligible due reminders" is not defined. Assumption, following US-037: it excludes `suppressed` and `unreachable`; `unknown` and `failed` stay in the denominator as not accepted. Whether "due" means every scheduled loan reminder that has fallen due or only `due_soon` is open. Assumption: results are shown by type and combined. Collection reminders (US-035) are shown separately. Fix this before launch.
- Assumption: "sent within 1 h" means `accepted_at` is no more than 1 h after `scheduled_for`. Fix how reminders delayed by an outage count before launch.
- The unique reminder key does not prove the provider sent no duplicate email. Assumption: report duplicates found in application and provider records, and state this limit. Which records can show a duplicate depends on the provider chosen.
- How long `Job` and `ProviderEvent` rows are kept and how often snapshots run are not settled. Assumption: snapshots run at least weekly and always before any purge. The 90-day reminder log period is a BRD proposal needing controller approval.
- Whether any manual follow-up outcome counts as completed is not defined. Assumption: report whether an attempt is recorded, without judging whether the member was reached.
