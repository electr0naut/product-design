---
id: US-029
title: Submit a fault report in the app
epic: E05
traces_to: [BR-014, BR-013, BR-012, NFR-011]
depends_on: [US-002, US-003, US-004, US-005, US-007, US-008, US-014, US-017, US-019, US-022, US-025, US-030, US-031, US-032, US-033]
components: [SafetyControl, AllocationEngine, ApiService, IdentityAccess, JobRunner, RecoveryLedger, WebClient, Localisation, PrimaryDatabase, POST /fault-reports, GET /support-info, "GET /tools/{id}", "GET /operations/{key}", LendingPoint, Account, Member, Tool, Reservation, ReservationIssue, Allocation, Loan, ToolBlock, SafetyReport, WarningTarget, IdempotencyRecord, Job, AuditEvent]
creates: [POST /fault-reports]
priority: Should
estimate: M
status: Draft
---

# US-029: Submit a fault report in the app

**As a** member, **I want** to submit a fault report in the app, **so that** I can tell the responsible person what is wrong.

## Acceptance Criteria
- [ ] Given a signed-in member viewing a tool, when they submit a description marked as a safety concern, then the report and a `reported_unsafe` block are saved in one transaction, with reservation flags, warning targets and an audit event. A confirmation of receipt is shown without waiting for anyone to review it.
- [ ] Given a report that is not marked as a safety concern, when it is submitted, then it is saved with `safety_concern` false and receipt is confirmed. No block is applied, and the screen never says the tool is safe.
- [ ] Given a tool that is on loan or already blocked, when a safety report is submitted, then a separate report and block are saved and existing blocks stay open. A current borrower is listed as needing a warning, and the tool can still be returned.
- [ ] Given a failed save or a lost response, when the form handles it, then it keeps the entered text and shows "Not saved" or "Result unknown", with the manual and fallback contacts. A retry with the same idempotency key creates no second report or block.
- [ ] Given a request with no session, no linked member record, an invalid description or an unknown tool, when it is sent, then it is refused (401, 403, 400 or 404 respectively) and nothing is saved. No response contains another member's identity.
- [ ] Given the report form on a phone, when it is tested against WCAG 2.1 AA with keyboard, screen reader and enlarged text, then results and gaps are recorded, with no conformity claim. The form says it is not an emergency channel and asks people not to enter health details.

## Technical Notes
- Endpoint: `POST /api/v1/fault-reports` (`x-release: v1.1`) with the `FaultReport` schema (`tool_id`, `description` up to 2000 characters, `safety_concern`), CSRF protection and `Idempotency-Key`.
- The reporter comes from the session, never from the request body.
- `SafetyControl` reuses the in-transaction block operation from US-025 and US-032. `AllocationEngine` is the only writer of `ReservationIssue`.
- `SafetyReport.responsible_person` comes from the `LendingPoint` safety contacts. The block commits with its ledger `Job`. A ledger failure does not undo it.
- If the request fails, the page must still show contacts already loaded from `GET /support-info`.
- `AuditEvent` detail and logs hold no report text.

## Tasks
- [ ] Add the non-safety report operation to `SafetyControl`, writing `SafetyReport` and `AuditEvent`.
- [ ] Add `POST /fault-reports` in `ApiService` with the `IdentityAccess` session and ownership policy, validation and `IdempotencyRecord` handling.
- [ ] Connect safety submissions to the `SafetyControl` block operation, including reservation flags, `WarningTarget` rows and the ledger `Job`.
- [ ] Build the report form and receipt confirmation in `WebClient`, linked from the tool view, with `Localisation` keys, the three result states and fallback contacts.
- [ ] Add `SafetyControl` PostgreSQL tests for atomic rollback, retries, several reports, a report racing check-out and member identity leakage.
- [ ] Run and record accessibility checks on the `WebClient` form.

## Open Questions
- This is Could in the pilot if the manual route is in place, and Should for the second release. It is the first optional item to cut.
- The design has no endpoint to list or read reports and no notification to the responsible person. Assumption: staff can see safety reports only through the tool's blocks, and there is no way to see non-safety reports. Settle how the responsible person learns of both kinds, and within what time, before release. A new endpoint or notification needs a design change and may need its own story.
- Assumption: the receipt confirmation is the on-screen saved result, and `receipt_confirmed_at` is set when the report is saved. It does not mean a person has read the report.
- Assumption: any signed-in account with a linked member record can report any tool, including staff who borrow, whether or not they have borrowed that tool or are currently eligible. A processing restriction does not stop a safety report. Privacy review must confirm this.
- No limit or moderation rule is set for false or abusive reports, and every safety report blocks a tool. Assumption: no separate report limit in this story. A mistaken report is handled by releasing its block (US-034) and keeping the report.
- Injury incidents follow the assigned manual duty. The wording that directs people to it is not settled.
- Retention and erasure of report text depend on controller decisions and E07.
