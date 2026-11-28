---
id: US-065
title: Reminder outcome measures and retained snapshots
epic: E10
traces_to: [BR-028, NFR-009, NFR-010]
depends_on: [US-037, US-038, US-062]
components: [PilotEvidence, OpsToolkit, JobRunner, PrimaryDatabase, pilot-metrics, Reminder, ProviderEvent, FollowUp, Job]
priority: Must
estimate: M
status: Draft
---

# US-065: Reminder outcome measures and retained snapshots

**As a** product owner, **I want** reminder outcome measures, **so that** I can check the reminder targets and the need for manual follow-up.

## Acceptance Criteria
- [ ] Given eligible due reminders in a period, when the measure runs, then it shows the count and percentage accepted by the provider (target at least 95%) and the count and percentage accepted within 1 h of schedule. Acceptance is never labelled as delivery.
- [ ] Given reminders that are delivered, bounced, failed, unknown or unreachable, when results are shown, then each outcome is counted separately. A reminder with recorded acceptance still counts as accepted after a later delivery or bounce, and an unknown result without it does not.
- [ ] Given reminder, provider event and job records, when the measure runs, then it reports duplicates (target none) and job failures. If the available records cannot establish whether duplicates were sent, it shows "incomplete", not zero.
- [ ] Given reminders needing manual follow-up, when the measure runs, then it shows how many need it and how many have a recorded `FollowUp`. A follow-up does not change a reminder to accepted or delivered.
- [ ] Given reminder delivery logs approaching their 90-day expiry, when the snapshot job runs, then an aggregate snapshot with no personal data is saved and remains readable after the source records expire. Rerunning it does not count a period twice.
- [ ] Given the snapshot job fails or records expired before capture, when the period is reported, then the failure raises an alert and the period shows "incomplete". If there are no eligible due reminders, percentages show "not measurable".

## Technical Notes
- `PilotEvidence` uses kind `metric_snapshot`. `JobRunner` takes snapshots with an idempotent handler, and the `OpsToolkit` `pilot-metrics` framework from US-062 reports them.
- Data: `Reminder` (`type`, `scheduled_for`, `status`, `first_attempt_at`, `accepted_at`, `failure_code`), `ProviderEvent`, `FollowUp` and `Job` (`status`, `attempts`, `last_error_code`).
- `FollowUp.reminder_id` is cleared when reminder logs expire, so follow-up links must be counted before then.
- NFR-010 is added to the traces because retained snapshots must not keep personal data beyond the source logs.
- `/api/v1/pilot-metrics` is deferred. Alerts for late reminders and bounces belong to operations monitoring, not this story.

## Tasks
- [ ] Add `pilot-metrics` queries for eligible, accepted and within-1-h counts from `Reminder`, with tests for status changes and no denominator.
- [ ] Add outcome, bounce, duplicate and job failure counts from `Reminder`, `ProviderEvent` and `Job`.
- [ ] Add manual follow-up need and coverage counts using `Reminder` and `FollowUp`.
- [ ] Define the aggregate `metric_snapshot` data and add the idempotent `JobRunner` snapshot job, with failure alerting and tests for personal data.
- [ ] Combine snapshots with unexpired records in `pilot-metrics` without double counting, mark gaps as "incomplete" and test reporting after source expiry.

## Open Questions
- "Eligible due reminders" is not fully defined, including whether "due" means only `due_soon` or every reminder that has fallen due. Assumption: results are shown by type and combined for `due_soon` and `overdue`, with the definition fixed before launch.
- Assumption: `suppressed` and `unreachable` reminders are outside the acceptance denominator and are shown separately by count. Reminders suppressed after an outage are also visible, so that exclusions do not hide missed contact.
- NFR-009 requires passing a reminder to the provider within 1 h, while the stored success time is `accepted_at`. Assumption: `accepted_at` minus `scheduled_for` is the measure.
- The unique key prevents duplicate `Reminder` rows but may not reveal a duplicate send by the provider. Assumption: provider evidence matched by `Reminder.id` is needed, depending on the chosen provider.
- Retention for `Job` and `ProviderEvent` records and for snapshots is not settled. The 90-day reminder log period is a proposal that needs controller approval.
- Snapshot frequency and how to treat bounces received after a snapshot are not settled. Assumption: snapshots are updated while source records exist, and the final one is taken before expiry.
- Collection reminders (US-035) are not a prerequisite. Assumption: they are shown separately if delivered.
