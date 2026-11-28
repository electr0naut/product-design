---
id: US-037
title: Automatic due and overdue emails
epic: E06
traces_to: [BR-017, NFR-009, NFR-010]
depends_on: [US-001, US-005, US-018, US-023, US-024, US-025, US-028, US-036]
components: [Reminders, JobRunner, EmailGateway, ApiService, EdgeProxy, Localisation, OpsToolkit, PrimaryDatabase, POST /webhooks/email, Reminder, ProviderEvent, Job, Loan, LoanRenewal, Member, LendingPoint, LendingRuleVersion]
priority: Must
estimate: XL
status: Draft
---

# US-037: Automatic due and overdue emails

**As a** member, **I want** automatic due and overdue emails without promotions, **so that** I know when to return a tool.

## Acceptance Criteria
- [ ] Given an open loan for a member with a usable email address, when a reminder falls due (proposed: the day before the due date, the day after, then weekly up to the agreed limit), then it is passed to the provider within 1 hour of its scheduled time. Provider acceptance is recorded as `accepted` and is not shown as delivery.
- [ ] Given a reminder is rendered and sent, when the message and logs are inspected, then the message uses the member's preferred language, has minimal personal data and no promotions, and has no tracking pixels or click or open tracking. Logs contain no reminder links, email addresses, tokens or message bodies.
- [ ] Given a scheduled reminder, when the loan has been returned, renewed or closed as a loss, or processing has been restricted, then nothing outdated or restricted is sent. If the member has no usable email address, the reminder is recorded as `unreachable`. A changed address is read at the final recheck.
- [ ] Given repeated scheduler runs, a temporary provider failure, a timeout or a worker crash, when processing resumes, then each loan, reminder type and scheduled time produces at most one message. An `unknown` result is looked up before any retry, and if it cannot be determined it is not resent and is left for manual follow-up. A permanent failure is recorded as `failed`.
- [ ] Given several reminders for one loan became due during an outage, when processing recovers, then only the latest relevant one is sent and the older ones are `suppressed`.
- [ ] Given a provider webhook, when its signature or timestamp is invalid, then it is rejected and nothing changes. Valid events update delivery or bounce status, duplicates are ignored, and a late `accepted` event never overwrites `delivered` or `bounced`.

## Technical Notes
- `Reminders` creates `due_soon` and `overdue` `Reminder` rows every 5 minutes, using `reminder_hour` and `overdue_repeat_limit`. Times are derived in the lending point's time zone and stored in UTC.
- The unique constraint on `(loan_id, reservation_id, type, scheduled_for)` prevents duplicate rows. Renewal suppresses unsent reminders for the old due date.
- `JobRunner` claims `Job` rows with `FOR UPDATE SKIP LOCKED`. Delivery of jobs is at-least-once, so handlers must be idempotent. Job payloads hold record references only.
- Before sending, recheck the loan, due date, restriction or objection decision, address and relevance. Commit `sending` before the call. No external call is made while a tool lock is held.
- `EmailGateway` provides `send(message, idempotency_key)`, `lookup(idempotency_key)` and `verify_webhook(headers, raw_body)`. `Reminder.id` is the key. A stale `sending` row becomes `unknown`. Resend with the key only within the provider's documented deduplication window.
- Resilience starting values: 3 s connect and 10 s read timeouts. Job retries after about 1, 5, 15 and 30 minutes with jitter, then hourly for up to 24 hours. The circuit breaker opens after 5 consecutive transient failures and probes after 5 minutes. Honour `Retry-After` and do not retry permanent 4xx errors.
- `POST /api/v1/webhooks/email` verifies the signature on the raw body, deduplicates `ProviderEvent.provider_event_id`, tolerates out-of-order events and stores no raw payload. It returns 204 for recorded or duplicate events.
- The provider must support send idempotency or lookup by caller-supplied reference. SPF, DKIM and DMARC are required.
- NFR-009 also requires at least 95% of eligible due reminders to be accepted. US-065 reports reminder outcomes. Alerts for reminder problems are covered in US-038.
- Exactly-once delivery cannot be guaranteed. A return that commits between the final recheck and the provider call can still be followed by a message.

## Tasks
- [ ] Add `Reminder` scheduling to `Reminders`: `due_soon` and `overdue` times, the repeat limit, `unreachable` rows and renewal suppression, with unique key and clock change tests.
- [ ] Add or extend the `JobRunner` send handler: job claiming, final recheck, suppression, the `sending` commit and latest-only outage recovery.
- [ ] Add the reminder operations to `EmailGateway` (`send` and `lookup`) with timeouts, error classification and a contract-tested fake provider.
- [ ] Add retry, backoff, circuit breaker, stale `sending` and `unknown` handling to `JobRunner`, with tests for crashes before and after provider acceptance.
- [ ] Add `POST /webhooks/email` through `EdgeProxy` and `ApiService`, with `verify_webhook`, `ProviderEvent` deduplication and ordered status rules.
- [ ] Add `es` and `ca` due and overdue templates to `Localisation`, with content, translation key and log scrubbing tests.
- [ ] Add per-installation email configuration, secrets and an SPF, DKIM, DMARC and tracking-disabled checklist to `OpsToolkit`.

## Open Questions
- This story is XL. Suggested split, with IDs to be agreed through the PRD story map: (1) scheduling, eligibility, suppression and templates; (2) sending, retry, `unknown` handling, outage recovery and email set-up; (3) webhooks and delivery status. The whole story, including all three parts, must be finished before US-038.
- Assumption: the proposed schedule applies, and `overdue_repeat_limit` counts only the weekly repeats after the day-after reminder. The pilot site must confirm the schedule, the limit, what the "weekly reminder limit" in PRD section 10 means and the overdue cut-off.
- Assumption: if a reminder's scheduled time has already passed when the loan is created or renewed (for example a same-day loan), no `due_soon` reminder is created.
- Assumption: US-001 delivers the basic `JobRunner` and `EmailGateway` sending used for invitations, and this story extends them. The documents do not say which story creates them. If US-001 does not, the work and estimate here grow.
- Assumption: reminders go to `Member.contact_value` when `contact_type` is `email`, otherwise the member is `unreachable`. The design also has `Account.email` as a delivery address and does not say which takes priority. Shared email addresses also need a Discovery decision.
- Assumption: processing restriction suppresses reminders, pending the controller's decision (design). The effect of a recorded objection depends on that decision and is not defined. It is also unsettled whether a suppressed, restricted member should appear for manual follow-up. US-044 sets these states, so test this story with prepared data.
- Assumption: reminders continue for a tool reported lost until a coordinator records the loss.
- Assumption: "eligible due reminders", the base for the 95% target, excludes `suppressed` and `unreachable` rows. The documents do not define it, including which reminder types count. Fix this before launch.
- No email provider has been selected. Its signature scheme, deduplication window, lookup support, rate limits, data location and terms must be checked. The webhook signature header in the API specification is a placeholder.
- Assumption: a webhook that arrives before its `provider_ref` is saved is kept as a `ProviderEvent` and applied once the reference is known.
- The controller must approve reminder log retention before real data. The 90-day figure is only a proposal.
