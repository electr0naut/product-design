---
id: US-038
title: Reminder issues and manual follow-up
epic: E06
traces_to: [BR-017, BR-008, NFR-009, NFR-010, NFR-012]
depends_on: [US-005, US-019, US-036, US-037]
components: [Reminders, ApiService, IdentityAccess, WebClient, Localisation, JobRunner, Telemetry, PrimaryDatabase, GET /reminder-issues, POST /follow-ups, Reminder, FollowUp, Loan, Reservation, Member, AuditEvent, IdempotencyRecord]
priority: Must
estimate: L
status: Draft
---

# US-038: Reminder issues and manual follow-up

**As a** volunteer, **I want** to see failed, bounced or unavailable reminders and record manual follow-up, **so that** members email can't reach are still contacted.

## Acceptance Criteria
- [ ] Given reminders that are `failed`, `bounced`, `unreachable` or `unknown` and cannot be resolved, when a volunteer or coordinator opens reminder issues, then each is listed with its reason, the related loan or reservation, and only the member and contact details needed to follow up. Provider acceptance is never labelled as delivery.
- [ ] Given a member with no email address, including an assisted member with no account, when a reminder falls due, then the volunteer sees that no automatic email can be sent, along with the member's recorded contact channel.
- [ ] Given a reminder issue, or a loan or reservation needing contact, when a volunteer records the method, outcome and time, then a follow-up is saved against exactly one loan or reservation, linked to the reminder where there is one, with the recorder and an audit event. The latest follow-up is visible with the issue.
- [ ] Given a follow-up with both or neither of `loan_id` and `reservation_id`, or an outcome over 500 characters, when it is submitted, then it is rejected with 400 and nothing is saved. In the form, the entered data is kept.
- [ ] Given a follow-up save whose response is lost, when it is retried with the same idempotency key, then only one follow-up exists and the original result is returned. The same key with different content returns 409, and the screen shows "Saved", "Not saved" or "Result unknown".
- [ ] Given an eligible reminder not accepted 30 minutes after its scheduled time, a failed reminder job or a bounce, when monitoring evaluates it, then the problem is tracked and the relevant alert signal is raised with no email address, reminder link or message content. A monitoring failure does not stop lending.

## Technical Notes
- `GET /api/v1/reminder-issues` and `POST /api/v1/follow-ups` are for volunteers and coordinators. Lists use cursor pagination. Writes need the session and CSRF token.
- `POST /follow-ups` takes `method`, `outcome`, `occurred_at`, exactly one of `loan_id` or `reservation_id`, and an optional `reminder_id`. `WebClient` always sends `Idempotency-Key`.
- The `FollowUp`, its `AuditEvent` and its `IdempotencyRecord` commit in one transaction. Audit detail holds no names or free text.
- `FollowUp.reminder_id` is set to null when the reminder log expires. The follow-up remains.
- `Telemetry` covers late reminders, dead jobs, job heartbeats and bounce rate. It scrubs data before it leaves the host. Alerts use a channel independent of the app and are not a 24/7 promise.
- The follow-up outcome is free text. Discourage health details and unnecessary personal data. It must be covered by erasure and retention.
- Reminder status comes from the US-037 pipeline and webhooks. Support for both subjects lets US-035 reuse this story for collection reminders.
- Sensitive responses use `Cache-Control: no-store`.

## Tasks
- [ ] Add `GET /reminder-issues` to `Reminders` and `ApiService`, with a minimal staff response model for loan and reservation subjects, pagination and role matrix tests.
- [ ] Add `POST /follow-ups` with validation, idempotency, `FollowUp`, `AuditEvent` and tests for lost responses, changed payloads and expired reminder links.
- [ ] Build the reminder issues list in `WebClient`, showing the reason, contact channel, no-email limit and latest follow-up, with `es` and `ca` keys in `Localisation`.
- [ ] Build the follow-up form in `WebClient`, with free-text guidance, kept input, idempotency key handling and clear save results.
- [ ] Add late reminder, dead job, heartbeat and bounce signals and alert rules from `Reminders` and `JobRunner` to `Telemetry`, with personal data scrubbing tests.

## Open Questions
- Assumption: an issue stays listed after follow-up, marked with the latest outcome, while its loan is open or its reservation is active. It then leaves the current list, and the records remain. The data model has no resolved state, and a failed contact attempt must not be treated as contact made.
- Assumption: `method` offers phone, in person, email and other, and `outcome` is free text. The API sets neither list.
- Assumption: the server rejects a `reminder_id` that belongs to a different loan or reservation.
- Assumption: follow-ups for loans without a reminder issue are accepted by the API, but a recording action on the overdue list (US-036) is not part of this story. Confirm whether volunteers need it there.
- Assumption: contact recorded in the reservation issue queue (US-022) stays separate from this screen. The documents do not say whether it also creates a `FollowUp`.
- Assumption: this story adds the reminder and bounce signals and rules. US-054 owns alert recipients, routing and the wider monitoring setup. The documents do not set this boundary, and live alert delivery must be checked once that setup exists. The bounce rate threshold is also unset.
- The pilot site must agree who checks reminder issues, how often and how quickly. If most members cannot use email, the PRD says to reopen the channel decision.
