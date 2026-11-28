---
id: US-035
title: Send a collection reminder by email
epic: E06
traces_to: [BR-018, NFR-009, NFR-010]
depends_on: [US-002, US-005, US-007, US-008, US-017, US-018, US-019, US-020, US-021, US-022, US-023, US-037, US-038]
components: [Reminders, AllocationEngine, JobRunner, EmailGateway, Localisation, PrimaryDatabase, Telemetry, GET /reminder-issues, "PATCH /reservations/{id}", Reminder, Job, Reservation, ReservationIssue, Allocation, Loan, ToolBlock, Tool, Member, LendingPoint, LendingRuleVersion]
creates: []
priority: Should
estimate: M
status: Draft
---

# US-035: Send a collection reminder by email

**As a** member, **I want** a collection reminder by email, **so that** I remember to pick up my reservation.

## Acceptance Criteria
- [ ] Given an active reservation with no blocking condition, for a member with an email contact, when its collection reminder is due, then one localised email is passed to the provider within 1 hour of the scheduled time under normal operation. It is recorded as `accepted`, not as delivered.
- [ ] Given a reminder email, when its content is checked, then it holds only what is needed to collect the reservation. It has no promotions, tracking pixels, click or open tracking, sign-in tokens or other person's identity.
- [ ] Given a reservation that has been cancelled, collected or marked missed before the final recheck, or a member whose processing restriction or objection decision stops reminders, when the job runs, then nothing is sent and the reminder is recorded as `suppressed`.
- [ ] Given a reservation whose tool is blocked, retired or still out on an overdue loan, or which has another open issue that stops check-out, when the job runs, then no email asks the member to collect it. The reminder is `suppressed`, and nothing about the reservation is cancelled or changed.
- [ ] Given a reservation whose start date changes before sending, when reminders are scheduled again, then the unsent reminder for the old date is suppressed and at most one message exists for each reservation, type and scheduled time, including after job retries and repeated scheduler runs.
- [ ] Given a member with no email address, a bounce, a permanent failure or an unresolved send result, when the reminder is processed, then it appears in reminder issues with the reservation as its subject, and an unresolved result is not sent again blindly.

## Technical Notes
- This story adds the `collection` type to the `Reminder` pipeline built in US-037. It reuses the same scheduler, claim, recheck, `sending`, lookup and webhook handling. The idempotency key is `Reminder.id`.
- `Reminder` rows for this type set `reservation_id` and leave `loan_id` empty.
- The final recheck reads reservation status, dates, restriction or objection decision, address and open `ReservationIssue` rows. Late-return, block and retirement conditions are checked live through `AllocationEngine`. No tool lock is held during the provider call.
- A date change through `PATCH /reservations/{id}` suppresses unsent reminders for the old date through the `Reminders` service interface.
- The `Telemetry` late-reminder and bounce alerts from US-038 must cover this type.
- Priority applies to the second release (v1.1). It may be delivered in the MVP if it fits.

## Tasks
- [ ] Add `collection` scheduling to the `Reminders` scheduler, using the local time zone and the `reminder_hour` from `LendingRuleVersion`.
- [ ] Add the reservation recheck in `Reminders` and `AllocationEngine`, including suppression for blocking conditions, and the hook for date changes in `PATCH /reservations/{id}`.
- [ ] Add Spanish and Catalan collection email templates in `Localisation` and send them through `JobRunner` and `EmailGateway`.
- [ ] Show reservation reminders in `GET /reminder-issues` and confirm that `Telemetry` alerts include them.
- [ ] Add `Reminders` tests for cancellation, collection, missed collection, date changes, blocked tools, duplicates, unknown results, restriction and daylight-saving days.

## Open Questions
- The PRD and design do not say when a collection reminder is sent. Assumption: once, at `reminder_hour` on the local day before the start date. Confirm with the pilot site.
- Assumption: a reservation made after that time, including a same-day one, gets no collection reminder.
- Assumption: a reservation with a blocking condition is suppressed and left for staff in the reservation issues queue (US-022). The member is not told automatically. A `rule_change` issue that US-022 marks as kept does not suppress the reminder. How other issue kinds affect it, and whether a reminder is restored if a condition clears before the scheduled time, need confirmation.
- Assumption: if the condition has cleared before the scheduled time, the reminder is sent, because the row is rechecked only when it is due.
- Whether collection hours or the collection place appear in the email is not settled. Assumption: tool name, start date, lending point name and collection hours only.
- Cooperation with a shared mailbox, where another person may read the message, is part of the Discovery decision on shared contact details.
