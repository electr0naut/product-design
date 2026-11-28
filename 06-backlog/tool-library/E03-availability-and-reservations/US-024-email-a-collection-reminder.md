---
id: US-024
title: Email a collection reminder
epic: E03
traces_to: [BR-016, NFR-012, NFR-015]
depends_on: [US-001, US-016, US-019, US-020, US-021, US-041, US-066]
components: [Notification Module, Job Worker, Localisation Module, Job, ReminderDelivery, ProviderEvent, /api/webhooks/email, Reservation, Member, LendingRules]
creates: []
priority: Should
estimate: M
status: Draft
---

# US-024: Email a collection reminder

**As a** member, **I want** an email reminder to collect my reserved tool, **so that** I don't miss the collection.

## Acceptance Criteria
- [ ] Given an active reservation for a member with an email contact, when the scheduled time in the lending point's time zone arrives, then a collection reminder reaches the email provider within 1 hour, and provider acceptance is not shown as delivery
- [ ] Given the member's preferred language is Spanish or Catalan, when the reminder is composed, then it uses the equivalent versioned template in that language, with minimal data, no promotional content, no tracking and no personal data in links
- [ ] Given the reservation is cancelled, collected or closed, its schedule has changed or privacy state excludes the recipient, when the final check runs before sending, then the old reminder is not sent
- [ ] Given repeated or concurrent job runs, when the same reservation reminder is processed, then its unique key prevents a duplicate send
- [ ] Given a temporary failure, when the provider is known not to have accepted the message, then it is retried on the bounded schedule. If acceptance is unclear and safe retry is not guaranteed, it is marked `unknown` and not sent again
- [ ] Given a permanent failure, a bounce or a member with no email, when it is recorded, then the reminder is stored as `failed`, `bounced` or `no_email`, and a later out-of-order event does not change `bounced` back to accepted

## Technical Notes
- `ReminderDelivery` uses `reservation_id`, `kind = collection` and a unique key of subject, kind and scheduled time.
- Reuses the reminder sending, retry, circuit breaker and webhook handling built for loan reminders (US-041), including `/api/webhooks/email` with signature verification.
- `sending` is committed before the provider call. Provider calls stay outside database transactions otherwise.

## Tasks
- [ ] Schedule a collection `ReminderDelivery` and `Job` when a reservation is created, and cover existing active reservations at rollout
- [ ] Cancel pending collection reminders when a reservation is cancelled, collected or closed
- [ ] Add the Spanish and Catalan collection templates through the Localisation Module and Notification Module, with completeness checks
- [ ] Extend the Job Worker send flow with the final reservation, schedule and privacy checks
- [ ] Verify that bounce and delivery events from `/api/webhooks/email` apply to collection reminders
- [ ] Add tests for timing, duplicates, skipped reservations, unclear outcomes and no-email members

## Open Questions
- The PRD sets no collection reminder timing. Assumption, to confirm: one reminder the day before the collection date at 09:00 local time.
- Assumption: if a reservation is made after that time, one reminder is sent at once only while the collection date is still in the future. No late reminder is sent on or after the collection date.
- The PRD does not say whether a flagged reservation, such as one for a blocked tool, still gets a reminder. Assumption: it is suppressed while a flag is open.
- NFR-012's 95% acceptance target refers to due reminders. Assumption: only its 1-hour timing applies here, and collection acceptance is reported separately.
- Assumption: US-041, a Must story, creates `ReminderDelivery`, `ProviderEvent`, `/api/webhooks/email` and the reminder send flow, because this Should story is planned for a later release.
- Assumption: US-066 provides the Localisation Module, and US-001 provides the Notification Module, Job Worker and `Job`.
- No email provider is selected, so its idempotency support is unverified.
