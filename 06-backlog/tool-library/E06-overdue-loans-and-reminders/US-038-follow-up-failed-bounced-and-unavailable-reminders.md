---
id: US-038
title: Follow up failed, bounced and unavailable reminders
epic: E06
traces_to: [BR-017, BR-008, NFR-009, NFR-012]
depends_on: [US-002, US-003, US-005, US-007, US-008, US-017, US-022, US-036, US-037]
components: [Reminders, JobRunner, EmailGateway, Telemetry, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, OpsToolkit, GET /reminder-issues, POST /follow-ups, GET /overdue-loans, Reminder, FollowUp, ProviderEvent, Job, Loan, Reservation, Tool, Member, AuditEvent]
creates: [GET /reminder-issues, Telemetry]
priority: Must
estimate: L
status: Draft
---

# US-038: Follow up failed, bounced and unavailable reminders

**As a** volunteer, **I want** to see failed, bounced or unavailable reminders and record manual follow-up, **so that** members email can't reach are still contacted.

## Acceptance Criteria
- [ ] Given reminders that are `failed`, `bounced`, `unreachable` or unresolved `unknown`, when a volunteer or coordinator opens reminder issues, then each shows its reason in plain words, the loan or reservation, tool, relevant date, member and recorded contact channel. An unknown result is not described as sent or failed, and an accepted reminder is never described as delivered.
- [ ] Given a member without email, including an assisted member with no account, when a reminder falls due, then the item appears in the list and states that no automatic email was sent.
- [ ] Given a reminder issue or an overdue loan, when staff record follow-up, then the method, outcome, actual time and recorder are saved with the loan or reservation, and the reminder where there is one. The item then shows the latest follow-up, and the delivery status does not change.
- [ ] Given a follow-up with both or neither subject, or a reminder that belongs to another subject, when it is submitted, then the server returns 400 and nothing is saved. A failed save keeps the entered values, a retry with the same idempotency key creates one record, and a member session gets 403 for both the list and the entry.
- [ ] Given an eligible reminder not accepted 30 minutes after its scheduled time, a dead reminder job, a stopped scheduler or worker, or a bounce rate above the configured threshold, when monitoring checks run, then the operator and backup contact are alerted through a channel independent of the app. A stopped process is detected by a missed heartbeat.
- [ ] Given telemetry or the monitoring service, when alert data is inspected, then it holds no email address, message body, token, link or member name. If the monitoring service fails, reminders and lending continue.

## Technical Notes
- Endpoints: `GET /api/v1/reminder-issues` (cursor pagination) and the existing `POST /api/v1/follow-ups`. `POST /follow-ups`, `FollowUp` and `Reminders` come from US-022 and are not rebuilt.
- `reminder_id` is enabled by US-037. Follow-up writes send an `Idempotency-Key`.
- Bounces reach `Reminder.status` through `POST /webhooks/email` and `ProviderEvent` (US-037).
- The overdue view from US-036 gains a follow-up action and shows the latest follow-up through `GET /overdue-loans`.
- This story sets up `Telemetry` for reminder alerts: job heartbeats for the scheduler and worker, late reminders, dead jobs and bounce rate. Scrubbing happens before data leaves the host. These alerts are not a 24/7 promise.
- No external monitoring call may delay or fail a lending transaction.
- The list must not rely on colour alone. Follow-up fields should discourage health details and unnecessary personal data.

## Tasks
- [ ] Add the issue query to `Reminders` and `GET /reminder-issues` in `ApiService`, with `IdentityAccess` role checks, the staff response model and pagination.
- [ ] Add the latest follow-up to the `GET /reminder-issues` and `GET /overdue-loans` responses, and complete any missing validation and `AuditEvent` coverage in `POST /follow-ups`.
- [ ] Build the reminder issues view and the follow-up form in `WebClient`, including the action on the overdue list, with `Localisation` keys and input kept after errors.
- [ ] Set up `Telemetry` with data scrubbing, and add `JobRunner` heartbeats for the scheduler and worker.
- [ ] Add `Telemetry` alerts for late reminders, dead jobs and bounce rate, with `OpsToolkit` configuration for both recipients and a short email-failure runbook.
- [ ] Add tests for `GET /reminder-issues` and `POST /follow-ups` covering each status, assisted members, validation, retries and role access.
- [ ] Add `Telemetry` tests for each alert, a silent worker, a monitor outage and the absence of personal data.

## Open Questions
- Assumption: as the earliest story that needs it and traces to NFR-012, this one creates `Telemetry`. US-054 must depend on this story and extend it for uptime, health, capacity and other alerts without creating it again. The story creating `OpsToolkit` is US-007.
- The estimate is at the upper end of L and assumes a hosted monitoring service can be configured with little custom code. No vendor is selected. If setup takes longer, treat this as XL and split `Telemetry` alerts from the desk list and follow-up, with a new ID in the PRD story map.
- The bounce-rate threshold, its time window and the alert recipients are not set.
- The PRD does not say when an issue leaves the list. Assumption: items for open loans or active reservations stay listed with their latest follow-up. They leave the default list when the loan closes or the reservation is no longer active. Whether staff can mark an item as handled needs a decision.
- Assumption: a later successful reminder does not remove an earlier issue for the same loan or reservation.
- Assumption: a `suppressed` reminder is not an issue. Whether members whose reminders are suppressed by restriction or objection may be contacted manually needs the controller's decision.
- Contact methods, outcome wording, who follows up and how quickly are not defined. How members without email, or who share contact details, are reached must be decided by the product owner and pilot site. If most cannot use email, the channel decision must be reopened.
- Assumption: an `unknown` result appears once a lookup has failed to settle it. It is not resent from this view, and no manual resend is provided.
