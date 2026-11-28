---
id: US-029
title: Submit a fault report in the app
epic: E05
traces_to: [BR-014, BR-013, BR-012, NFR-011]
depends_on: [US-002, US-030, US-032, US-033]
components: [WebClient, ApiService, SafetyControl, AllocationEngine, Localisation, EG-Safety, POST /fault-reports, GET /operations/{key}, SafetyReport, ToolBlock, WarningTarget, ReservationIssue, LendingPoint, AuditEvent, IdempotencyRecord, RecoveryLedger]
priority: Should
estimate: M
status: Draft
---

# US-029: Submit a fault report in the app

**As a** member, **I want** to submit a fault report in the app, **so that** I can tell the responsible person what is wrong.

## Acceptance Criteria
- [ ] Given a signed-in member on a tool's report screen, when they submit a description marked as a safety concern, then the report and a `reported_unsafe` block are saved in one transaction, and the member sees confirmation that it was received.
- [ ] Given the tool is on loan or has active reservations, when a safety report is submitted, then the affected reservations are flagged, warning targets are listed for staff and the loan can still be returned. No target is marked as warned automatically.
- [ ] Given the report screen, when it is shown in Spanish or Catalan, then it says this is not an emergency channel, discourages health and unnecessary personal details, and shows the manual route and fallback contact.
- [ ] Given a submission is rejected or fails, when the member sees the result, then the screen shows "Not saved", keeps the entered data and shows the manual and fallback contacts.
- [ ] Given the response to a submission is lost, when the member checks the result or retries with the same idempotency key, then an unknown result is shown as "Result unknown" until resolved, and no second report or block is created.
- [ ] Given a keyboard or screen-reader user, when they complete the form with valid or invalid input, then all controls are labelled, errors and the saved result are readable and announced, and no status relies on colour alone. The form is designed and tested to WCAG 2.1 AA, with no conformity claim.

## Technical Notes
- `POST /api/v1/fault-reports` (`EG-Safety`, marked v1.1) takes `tool_id`, `description` (up to 2,000 characters) and `safety_concern`. It needs a session, a CSRF token and accepts an `Idempotency-Key`, which `WebClient` always sends.
- `SafetyControl` saves `SafetyReport` and `ToolBlock` using the block service from US-032, so reservation flags, audit and ledger behaviour match staff blocks. Warning targets come from US-033.
- The server takes the reporter from the session, never from the request. The response contains no other person's identity.
- A failed warning step or ledger shipment never undoes the block.
- `GET /api/v1/operations/{key}` returning `not_found` means no committed result is visible at that moment. Retrying with the same key is safe.
- Release: PRD section 8 puts this story in v1.1. It is an optional pilot Could if there is capacity and is the first item to cut. The manual route (US-030, US-031) must exist either way.

## Tasks
- [ ] Add the `POST /fault-reports` contract and endpoint in `ApiService`, with validation, member authorisation, CSRF, idempotency and role tests.
- [ ] Add the `SafetyControl` in-app report path that saves `SafetyReport`, `ToolBlock` and `AuditEvent` atomically through the US-032 block service, with rollback and repeat-submission tests.
- [ ] Build the `WebClient` report form with the not-emergency notice, free-text guidance, receipt confirmation and the saved, not-saved and unknown states.
- [ ] Add `es` and `ca` `Localisation` messages and run keyboard, screen-reader, contrast and text-enlargement checks.
- [ ] Add integration tests for reports on loaned and reserved tools, several reports on one tool, and a report racing a reservation.

## Open Questions
- Assumption: a report with `safety_concern = false` is saved without a block. The PRD only requires safety reports to block. The design has no endpoint or screen for staff to read, receive or act on such a report, so this must be settled before build. The alternative is to block every in-app report.
- Assumption: the member chooses `safety_concern`, with no preselected answer. The wording, and what to do when the member is unsure, are not settled.
- Assumption: an in-app report uses a new `SafetyReport.source` value such as `app`, which is not in the manual report source list. `received_at` and `receipt_confirmed_at` are the server's save time.
- On-screen confirmation shows the system saved the report, not that the responsible person has seen it. How that person is notified, and how quickly they must look, are not settled. Assumption: the screen does not say a person has read it.
- Assumption: any signed-in member can report any visible tool, whether or not they have borrowed it. Whether staff also use this form, and whether an ineligible member may report, are not settled.
- The handling of false or abusive free text and any report-specific rate limit are not defined. Assumption: no automatic judgement or penalty applies, and the report and block remain until staff act.
- Injury incidents go to the assigned manual duty. Assumption: the screen directs members there, using wording and a contact the site must approve.
