---
id: US-041
title: Send due and overdue emails without promotion or duplicates
epic: E06
traces_to: [BR-011, NFR-004, NFR-012, NFR-015]
depends_on: [US-001, US-002, US-005, US-007, US-016, US-029, US-030, US-031, US-066]
components: [Notification Module, Job Worker, Job, ReminderDelivery, Lending Module, Localisation Module, /api/loans, "/api/loans/{id}/return", /api/auth/session, Loan, Member, Tool, LendingRules]
creates: [ReminderDelivery]
priority: Must
estimate: XL
status: Draft
---

# US-041: Send due and overdue emails without promotion or duplicates

**As a** member, **I want** automatic due and overdue emails without promotional content or duplicates, **so that** I remember to return the tool.

## Acceptance Criteria
- [ ] Given an open loan for a member whose contact channel is email, when each scheduled time arrives (the day before the due date, the day after it and one week after the first overdue reminder), then the matching reminder reaches the Email Provider within 1 hour while the provider is available, and its status and acceptance time are recorded without describing acceptance as delivery
- [ ] Given a reminder is due, when the sweep is rerun, workers run at the same time or a check-out request is retried, then only one `ReminderDelivery` exists for that loan, reminder type and scheduled time, and the provider is not sent a duplicate
- [ ] Given a reminder email, when the member receives it, then it is in their preferred language (Spanish or Catalan) with equivalent meaning, has no promotional content or open or click tracking, holds only minimal data, and any link contains no personal data, expires and requires sign-in for personal content
- [ ] Given a loan is returned, its schedule has changed or its borrower is excluded by privacy state, when the check made immediately before sending runs, then the outdated or excluded reminder is not sent, and a recorded return also cancels the loan's pending reminders in the same transaction
- [ ] Given a timeout or crash leaves it unclear whether the provider accepted a reminder, when the job recovers, then it retries only if the provider guarantees idempotency for that period; otherwise it marks the reminder `unknown` and does not resend it. Failures known not to have been accepted are retried on the bounded schedule and end as `failed`
- [ ] Given the sweep or the provider was unavailable, when processing resumes, then missed reminders are caught up without duplicates: no due reminder is sent once the loan is overdue, and if both overdue reminders were missed only the latest is sent

## Technical Notes
- The Notification Module composes and schedules reminders. The Job Worker claims `Job` rows with `FOR UPDATE SKIP LOCKED`. Jobs commit with the change that creates them, and payloads hold IDs only.
- `ReminderDelivery` has a unique key of `subject:kind:scheduled_at` and exactly one subject (loan or reservation). This story uses the kinds `due`, `overdue_1` and `overdue_2`. Collection reminders belong to US-024.
- Check-out through `/api/loans` (reserved and walk-in) creates the reminder schedule. `/api/loans/{id}/return` cancels pending reminders. If the member has no email contact, record `no_email` as soon as the loan is created; US-042 displays it.
- Provide a service operation that cancels old pending reminders and creates or reactivates reminders for a new due date, so that due-date corrections (US-044) can call it.
- Send through `EmailGateway.send(message, idempotency_key)`. Commit `sending` before the call, and keep external calls outside database transactions. No user request waits for the provider.
- Design proposals:
  - Send at 09:00 local time.
  - Use a 3 s connect timeout and a 10 s total timeout.
  - Retry after about 1, 5 and 15 minutes, then every 30 minutes, with jitter. Obey `Retry-After` and stop after 24 hours.
  - Open the circuit breaker after 5 consecutive transient failures and probe after 2 minutes. Jobs stay queued.
- If a loan is made after the due-reminder time, send the due reminder at once only while the loan is not yet due, and mark it separately in timeliness measures.
- Use bilingual versioned templates in the Localisation Module, selected by `Member.preferred_language`. A missing translation fails the build.
- Links require sign-in through `/api/auth/session`. Provider calls use TLS, the API key is a per-installation runtime secret, and logs hold no email addresses or message bodies.
- The sending domain needs SPF, DKIM and DMARC.
- `ReminderDelivery` records must support reporting acceptance and timeliness against NFR-012. Software tests cannot show that the 95% acceptance target is met; it is measured in operation. Alerts for failed or missed sweeps, `unknown`, overdue queue items and low acceptance belong to US-068.

## Tasks
- [ ] Add the `ReminderDelivery` migration with its constraints, unique key, pending index and database role grants
- [ ] Add schedule, cancel and reschedule operations to the Notification Module, including `no_email`, with local time and daylight saving tests
- [ ] Connect scheduling to both check-out paths on `/api/loans` and cancellation to `/api/loans/{id}/return` in the Lending Module, in the same transaction
- [ ] Add Spanish and Catalan reminder templates to the Localisation Module, with expiring sign-in links and tests for placeholders, content and personal data
- [ ] Add the reminder send job to the Job Worker with the final check, the `sending` commit and acceptance recording
- [ ] Add timeouts, bounded retries, the circuit breaker and `unknown` handling to the reminder send path
- [ ] Add the reminder sweep and catch-up rules to the Job Worker, with concurrency, crash and duplicate tests
- [ ] Configure TLS provider access, the secret, disabled tracking and SPF, DKIM and DMARC for the sending domain, and record how each was checked

## Open Questions
- This story is too big for 1-3 days. Proposed split, which needs a PRD story map change before new IDs are used:
  - (a) `ReminderDelivery`, scheduling, cancellation, rescheduling, `no_email` and the check-out and check-in connections.
  - (b) Templates, links, the send job, the final check, acceptance recording and sending domain setup.
  - (c) Retries, the circuit breaker, `unknown` handling, the sweep and catch-up.
- Assumption: the reminder days are the PRD's proposed schedule, so `overdue_2` falls 8 days after the due date. The schedule and the 09:00 send time need confirmation.
- No email provider has been selected. Its idempotency guarantee, rate limits, terms, location and webhook behaviour are unverified.
- The controller must decide how restricted and blocked records are treated. Assumption until then: no reminders go to `restricted`, `blocked` or `erased` members, and the reminder is recorded as `suppressed`.
- Assumption: eligibility for email depends on `Member.contact_type` being `email` with a contact value, not on the account's login email. Members without a sign-in account still get the email.
- It is not settled how a member without an account, or with a different contact and login email, can use a sign-in link. Assumption: the essential facts (tool name and due date) are in the email, so no sign-in is needed to act on it.
- The link lifetime, destination and exact email content are not set. Assumption: content is limited to the lending point, tool name, due date and return prompt. The wording in both languages needs review.
- The design does not say how to mark a late-created due reminder for timeliness measures, and `ReminderDelivery` has no field for it. It also does not settle a loan made on its due date, or one made the day before after 09:00. Assumption: both are sent at once, because neither loan is overdue.
- Assumption: if a contact, language or privacy state changes after scheduling, the check before sending uses current values. It is not settled whether adding an email address later revives a `no_email` reminder.
- A return recorded during a provider call can still cross with an email. The design accepts this.
- Assumption: US-001 creates the Job Worker, `Job`, the Notification Module and the email gateway with its secret handling for account email. US-029 creates the Lending Module, `Loan` and `/api/loans`; US-030 adds the walk-in path. US-002 provides `/api/auth/session` and US-066 the Localisation Module. Confirm this when E01, E04 and E10 are expanded.
- Due-date corrections (US-044) must call the reschedule operation. US-044 should depend on this story. Backdated loans and returns (US-064) must also schedule or cancel reminders, and it is not settled which past reminders a backdated loan should create.
- Assumption: restore reconciliation of reminders belongs to US-067, and deleting delivery logs after the proposed 90 days belongs to US-056.
