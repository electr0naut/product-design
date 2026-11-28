---
id: US-035
title: Collection reminder by email
epic: E06
traces_to: [BR-018, NFR-009, NFR-010]
depends_on: [US-019, US-021, US-037, US-038]
components: [Reminders, JobRunner, EmailGateway, Localisation, PrimaryDatabase, Reminder, Job, Reservation, ReservationIssue, Member, LendingPoint, LendingRuleVersion]
priority: Should
estimate: M
status: Draft
---

# US-035: Collection reminder by email

**As a** member, **I want** a collection reminder by email, **so that** I remember to pick up my reservation.

## Acceptance Criteria
- [ ] Given an active reservation for a member with a usable email address, when its collection reminder becomes due, then one `collection` reminder is passed to the email provider within 1 hour of its scheduled time. Provider acceptance is recorded as `accepted` and is not shown as delivery.
- [ ] Given a collection reminder is about to be sent, when it is rendered, then it uses the member's preferred language (`es` or `ca`). It has no promotional content, only the personal data needed for collection, no tracking pixels, and no click or open tracking.
- [ ] Given a reminder has been scheduled, when the reservation is cancelled, collected or marked missed, its dates change, or the member's processing is restricted before sending, then the final recheck suppresses the outdated or restricted message.
- [ ] Given the scheduler runs again or a worker restarts, when the same reservation, reminder type and scheduled time are processed, then no second message is produced. An uncertain send that cannot be resolved is not resent and appears in reminder issues.
- [ ] Given a member has no usable email address, or the message permanently fails or bounces, when the reminder is processed or the provider event arrives, then it appears in reminder issues as `unreachable`, `failed` or `bounced`, and a volunteer can record follow-up against the reservation.

## Technical Notes
- `Reminders` creates `Reminder` rows with `type = collection`, `reservation_id` set and `loan_id` empty.
- The unique constraint on `(loan_id, reservation_id, type, scheduled_for)` prevents duplicate rows. `Reminder.id` is the send idempotency key.
- Reuse the US-037 pipeline: `JobRunner`, `Job`, `EmailGateway.send` and `lookup`, retry and `unknown` handling, and webhook status updates.
- Just before sending, recheck the `Reservation`, its dates, the `Member` restriction or objection decision, the address and relevance. Commit `sending` before the provider call.
- `scheduled_for` is derived in the `LendingPoint` time zone and stored in UTC.
- `LendingRules` has `reminder_hour` but no setting for how far ahead a collection reminder is sent.
- US-038 provides `GET /reminder-issues` and `POST /follow-ups`.
- This priority applies to the second release. Collection reminders are due by then (PRD sections 3, 4.6 and 8).
- A cancellation that commits between the final recheck and the provider call can still be followed by a message.

## Tasks
- [ ] Add `collection` scheduling to `Reminders`: create `Reminder` rows for active reservations in the lending point's time zone, with tests for duplicate runs and clock change days.
- [ ] Add the collection recheck and suppression rules to the `JobRunner` send handler, with tests for cancellation, collection, missed status, date change, restriction and changed address.
- [ ] Add `es` and `ca` collection email messages to `Localisation`, with tests for content, personal data and missing translation keys.
- [ ] Add end-to-end tests through `EmailGateway` and reminder issues for accepted, `unknown`, `failed`, `bounced` and `unreachable` collection reminders.

## Open Questions
- Assumption: the reminder is sent at `reminder_hour` on the day before the reservation's start date. Neither the PRD nor the technical design sets the timing, and `LendingRules` has no field for it. The pilot site needs to confirm it.
- Assumption: a reservation made after that scheduled time, including a same-day one, gets no collection reminder and no reminder issue.
- Assumption: no collection reminder is sent while the reservation has an open `ReservationIssue`, or its tool is blocked or has an overdue loan. Flagged reservations do not authorise check-out, but the documents do not say whether to suppress the email. Confirm this before build, including whether a reminder is sent if the issue clears later.
- Assumption: reservations with multi-day periods get one reminder, with no repeats.
- Assumption: this story ships in v1.1 unless it is delivered earlier. The MVP list does not include it, and v1.1 includes it "if not already delivered". The v1.1 funding and capacity decision still applies.
