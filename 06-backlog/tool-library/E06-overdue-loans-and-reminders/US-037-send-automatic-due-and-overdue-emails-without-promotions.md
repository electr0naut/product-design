---
id: US-037
title: Send automatic due and overdue emails without promotions
epic: E06
traces_to: [BR-017, NFR-009, NFR-010]
depends_on: [US-002, US-005, US-007, US-008, US-017, US-018, US-022, US-023, US-024, US-025, US-028]
components: [Reminders, JobRunner, EmailGateway, ApiService, Localisation, PrimaryDatabase, POST /webhooks/email, POST /follow-ups, "POST /loans/{id}/renew", Reminder, ProviderEvent, FollowUp, Job, Loan, Tool, Member, LendingPoint, LendingRuleVersion]
creates: [Reminder, ProviderEvent, POST /webhooks/email]
priority: Must
estimate: XL
status: Draft
---

# US-037: Send automatic due and overdue emails without promotions

**As a** member, **I want** automatic due and overdue emails without promotions, **so that** I know when to return a tool.

## Acceptance Criteria
- [ ] Given an open loan for a member with an email contact, when `reminder_hour` is reached on the day before the due date, the day after it, and then weekly up to `overdue_repeat_limit`, then the matching email in the member's preferred language is passed to the provider within 1 hour under normal operation. Success is recorded as `accepted` with its time and provider reference, and is not shown as delivered.
- [ ] Given any due or overdue email, when its content is checked, then it holds minimal personal data and no promotions, tracking pixels, click or open tracking, or sign-in tokens. Application logs and job payloads hold no address, message body or link.
- [ ] Given a loan that was returned, had a loss recorded or was renewed, or a member whose restriction or objection decision stops reminders, when the final recheck runs, then nothing is sent and the reminder is `suppressed`. A renewal also suppresses unsent reminders for the old due date. A member with no email address gets an `unreachable` reminder instead of a send.
- [ ] Given repeated scheduler runs, retries or a worker crash before or after provider acceptance, when jobs resume, then there is at most one reminder per loan, type and scheduled time. A stale `sending` row or a timeout becomes `unknown` and is looked up before any retry. If it still cannot be determined, it is not resent. Temporary failures retry with backoff, and permanent ones become `failed` without retry.
- [ ] Given an outage that left several reminders for one loan due, when processing resumes, then only the latest relevant one is sent and the older ones are `suppressed`.
- [ ] Given provider webhooks, when events are duplicated or arrive out of order, then each is applied once and `accepted` never overwrites `delivered` or `bounced`. A request with an invalid signature or timestamp is rejected and changes nothing. No raw payload is stored.

## Technical Notes
- This story creates `Reminder` and `ProviderEvent`. `Reminder` is unique on `loan_id`, `reservation_id`, `type` and `scheduled_for` (nulls not distinct), with exactly one subject.
- Types built here are `due_soon` and `overdue`. US-035 adds `collection`.
- The scheduler runs every 5 minutes. The worker claims a `Job`, rechecks the loan, due date, restriction or objection decision, address and relevance, commits `sending`, then calls `EmailGateway.send` with `Reminder.id` as the idempotency key. No tool lock is held during the call.
- Resend with the same key only within the provider's documented deduplication window.
- Apply the common resilience policy: job backoff of about 1, 5, 15 and 30 minutes, then hourly up to 24 hours; honour `Retry-After`; use the circuit breaker.
- A return that commits between the final recheck and the provider call can still receive a message. Exactly-once delivery cannot be guaranteed.
- `POST /api/v1/webhooks/email` uses `EmailGateway.verify_webhook` on the raw body, deduplicates by `provider_event_id` and returns 204 for recorded or duplicate events.
- This story adds the foreign key from `FollowUp.reminder_id` to `Reminder` with `ON DELETE SET NULL`, and enables `reminder_id` in `POST /follow-ups`, as US-022 requires.
- The renewal hook runs through the `Reminders` service interface in the `POST /loans/{id}/renew` transaction, as US-028 requires.
- SPF, DKIM and DMARC must be set for the sending domain.

## Tasks
- [ ] Add the `Reminder` and `ProviderEvent` migrations in `PrimaryDatabase`, including constraints and the `FollowUp.reminder_id` foreign key, and enable that field in `POST /follow-ups` with a check that the reminder matches the subject.
- [ ] Add the `Reminders` scheduler in `JobRunner` for `due_soon` and `overdue`, using `LendingRuleVersion`, the `LendingPoint` time zone, `unreachable` items and latest-only recovery after an outage.
- [ ] Add the send handler in `Reminders` and `JobRunner` with the final recheck, status changes, `EmailGateway` lookup for unknown results and retry rules.
- [ ] Add the renewal suppression hook between `Reminders` and `POST /loans/{id}/renew`.
- [ ] Add Spanish and Catalan due and overdue templates in `Localisation`, and disable provider tracking in `EmailGateway`.
- [ ] Add `POST /webhooks/email` in `ApiService` with `EmailGateway` signature verification, `ProviderEvent` deduplication and ordered status updates.
- [ ] Add and document SPF, DKIM and DMARC setup and checks for `EmailGateway`.
- [ ] Add `Reminders` tests for crashes around acceptance, return, renewal, outage recovery, restriction, daylight-saving days, repeated and unordered webhooks and log scrubbing.

## Open Questions
- This is XL. Proposed split: (1) `Reminder`, scheduling, suppression and the renewal hook; (2) sending, retries, unknown results, templates and domain authentication; (3) `POST /webhooks/email` and `ProviderEvent`. Add the new IDs to the PRD story map before splitting, and update the dependencies of US-035 and US-038.
- The schedule is a PRD proposal. The pilot site must confirm it, `reminder_hour` and the weekly limit. Assumption: `overdue_repeat_limit` counts the weekly repeats after the first day-after reminder, and weekly means every 7 days from that reminder.
- Assumption: a reminder whose time had already passed when the loan was created or renewed, such as the day-before reminder for a same-day loan, is not sent.
- Assumption: a changed rule version applies to reminders not yet created. Existing unsent rows keep their scheduled time.
- Assumption: the address is `Member.contact_value` when `contact_type` is `email`. The account email is not used as a fallback.
- Assumption: the email holds only the tool name, due date and lending point name, with no link.
- The share of eligible due reminders accepted must be at least 95% (NFR-009). Assumption: "eligible" excludes `suppressed` and `unreachable` reminders. Fix this definition with the reminder measures (US-065) before launch.
- Assumption: if retries run out after 24 hours, the reminder becomes `failed`. A late send after the 1-hour target is still attempted while it remains relevant.
- Assumption: webhook events that match no reminder, such as those for invitation or recovery email, change no reminder. Whether they are kept is not settled.
- Whether reminders are sent for exception loans from paper entry or for test loans is not settled. Assumption: open exception loans get them; test loans do not send to real addresses.
- The effects of restriction and objection need the controller's decision. US-044 sets these values; this story tests them with fixtures. `restore_hold` must stop sending, which the restore story must test.
- No provider is selected. It must support send idempotency or lookup by caller-supplied reference, and signed webhooks. The signature header and deduplication window depend on it.
- The reminder delivery log retention of 90 days is a BRD proposal needing controller approval before real data. No story is yet named here for purging it. Measures must be exported before logs expire.
