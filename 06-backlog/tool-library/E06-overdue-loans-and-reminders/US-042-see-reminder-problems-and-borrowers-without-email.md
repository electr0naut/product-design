---
id: US-042
title: See reminder problems and borrowers without email
epic: E06
traces_to: [BR-011, NFR-002, NFR-011, NFR-012]
depends_on: [US-001, US-005, US-007, US-029, US-041]
components: [Web Client, API Application, Notification Module, /api/reminders/problems, /api/webhooks/email, ReminderDelivery, ProviderEvent, Loan, Member, Tool, UserAccount]
creates: [/api/reminders/problems, /api/webhooks/email, ProviderEvent]
priority: Must
estimate: L
status: Draft
---

# US-042: See reminder problems and borrowers without email

**As a** volunteer, **I want** to see failed or bounced reminders and borrowers with no email address, **so that** I know whom to contact manually.

## Acceptance Criteria
- [ ] Given reminders with status `failed`, `bounced`, `unknown` or `no_email`, when a volunteer or administrator opens the problems view, then each is listed with borrower, tool, reminder type, scheduled time and a plain-text reason, and `unknown` is not described as either sent or failed
- [ ] Given a new loan whose borrower has no email contact, when the check-out is saved, then the borrower appears in the view for manual contact without waiting for a scheduled reminder time
- [ ] Given a correctly signed permanent bounce event for a reminder, when `/api/webhooks/email` receives it, then the reminder is marked `bounced`, the bounce time is recorded and it appears in the view
- [ ] Given a webhook request with a missing or invalid signature, or a stale timestamp where the provider supplies one, when it is received, then it is rejected and no `ProviderEvent` or `ReminderDelivery` is created or changed
- [ ] Given events that are repeated, out of order or received before the provider message ID is saved, when they are processed, then each event ID takes effect once, an early event is stored and matched later, and a `bounced` reminder never returns to `accepted`
- [ ] Given a member, a signed-out visitor or a session from another installation, when it calls `/api/reminders/problems`, then the request is refused and no data is returned

## Technical Notes
- `GET /api/reminders/problems` and `POST /api/webhooks/email` are in the Notification API. The first is for volunteers, which includes MFA-verified administrators.
- The webhook uses the provider signature instead of a session and CSRF token. Verify it over the raw body through `EmailGateway.parse_webhook(headers, body)`.
- `ProviderEvent` holds the event ID, message ID, event type and time. Deduplicate by event ID and keep raw payloads and recipient addresses out of records and logs.
- The Notification Module matches events to `ReminderDelivery.provider_message_id`. This includes matching stored early events when the send path from US-041 saves the message ID. Update status safely when the webhook and the send job run at the same time.
- Apply privacy states through the shared query functions. Use cursor pagination and `Cache-Control: no-store`. The Web Client shows each problem in text, not only colour.
- NFR-011 and NFR-012: bounces are recorded and every permanent bounce appears in the application. Operator alerts for unusual bounce volume, `unknown` reminders and failed or missed sweeps belong to US-068.
- Both endpoints use generic schemas in the design. Define their typed contracts before building.

## Tasks
- [ ] Define the typed contracts for `/api/reminders/problems` and `/api/webhooks/email` and update the OpenAPI specification
- [ ] Add the `ProviderEvent` migration and database role grants
- [ ] Add `/api/webhooks/email` with raw-body signature and timestamp checks, request size limits and tests for rejected requests
- [ ] Add event processing to the Notification Module, with deduplication, status ordering, early-event matching and concurrency tests
- [ ] Add `GET /api/reminders/problems` with role checks, privacy-state filtering and pagination, plus role and cross-installation tests
- [ ] Build the reminder problems screen in the Web Client with loading, empty and error states and Spanish and Catalan translation keys, never showing a load failure as an empty list

## Open Questions
- Assumption: L holds only if the chosen provider has a documented webhook signature and event format and a test facility. No provider has been selected. If provider setup adds substantial work, split the webhook and event processing from the problems view. This needs a PRD story map change.
- The PRD does not say whether the view shows contact details. Assumption: it shows the borrower's recorded contact type and value to volunteers for manual follow-up, with "no contact recorded" for `none`. This needs privacy confirmation.
- The controller must decide how `restricted` and `blocked` borrowers appear. Assumption until then: identity and contact details are hidden, and the entry shows the tool and reminder only. `erased` identities are never shown. It is also not settled whether `suppressed` reminders, including those suppressed after a restore, belong in this view. The design requires restore reconciliation to list them for manual follow-up, so US-067 must settle this.
- Neither source defines marking a problem as contacted, dismissing it or when it leaves the list. This story adds no such action. Assumption: problems for open loans are listed, newest first. Confirm whether unresolved problems should stay visible after a return until retention removes them.
- A loan without email has one `no_email` record per scheduled reminder under US-041's records, unless that story decides otherwise. Assumption: the view groups them into one entry per loan.
- Temporary bounces, complaints and `delivered` events depend on the provider. Assumption: only permanent bounces become `bounced`. Temporary events are stored without adding a problem. Complaint handling needs a decision.
- Assumption: events that match no reminder, such as those for invitation or recovery email, are stored in `ProviderEvent` and do not appear in this view. Their retention period is not set.
- Collection reminder problems and unsendable collection reminders belong to US-025, which can extend this endpoint.
