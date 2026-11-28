---
id: US-036
title: List overdue loans
epic: E06
traces_to: [BR-016]
depends_on: [US-002, US-003, US-005, US-007, US-008, US-017, US-022, US-023, US-025]
components: [Reminders, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /overdue-loans, Loan, Tool, Member, LendingPoint]
creates: [GET /overdue-loans]
priority: Must
estimate: M
status: Draft
---

# US-036: List overdue loans

**As a** volunteer, **I want** a list of overdue loans, **so that** I know which returns need attention.

## Acceptance Criteria
- [ ] Given open loans whose due date is before today in the lending point's time zone, when a volunteer or coordinator opens the list, then each is shown with its tool name and code, borrower, due date and the borrower's recorded contact channel.
- [ ] Given a loan due today, when the list is read at any time that local day, then it is not listed. It appears from the start of the next local day without any scheduled job, including across daylight-saving changes.
- [ ] Given a listed loan, when it is returned, has a loss recorded or gets a due date of today or later, then it is no longer listed on the next read.
- [ ] Given a member session or no session, when the list is requested, then the server returns 403 or 401 respectively and no loan or borrower data is returned.
- [ ] Given more results than one page, when staff move through the list, then cursor pagination returns 25 by default and at most 100. With no overdue loans, a clear empty state is shown.
- [ ] Given the list cannot be loaded, such as on a lost connection, when the view is shown, then it says loading failed and offers a retry. It never shows the failure as "no overdue loans".

## Technical Notes
- Endpoint: `GET /api/v1/overdue-loans`, for volunteers and coordinators, with `cursor` and `limit`.
- Overdue is derived, never stored: `returned_at` and `loss_recorded_at` are empty, and `due_date` is before the local date from `LendingPoint.timezone`.
- The query uses the partial index on open loans by due date (`ix_loan_due_open`).
- Use a staff response model with only the member data the desk task needs. Responses use `Cache-Control: no-store`.
- Overdue status must not rely on colour alone.
- The `Reminders` module exists from US-022. Recording follow-up from this list is added in US-038.

## Tasks
- [ ] Add the overdue query to `Reminders`, with local-date handling, and any missing `Loan` index in `PrimaryDatabase`.
- [ ] Add `GET /overdue-loans` in `ApiService` with `IdentityAccess` role checks, the staff response model and cursor pagination.
- [ ] Build the overdue list view in `WebClient`, with `Localisation` keys, empty and error states and a text label for overdue status.
- [ ] Add tests for `GET /overdue-loans` covering the due-date boundary, daylight-saving days, returned and lost loans, a changed due date, pagination and the role matrix.

## Open Questions
- The overdue cut-off "after the end of its due date" is a PRD proposal. The pilot site must confirm it against collection hours.
- Assumption: the oldest due date is listed first, with a stable tie-break by loan ID. The PRD sets no order, filter or search.
- Assumption: open exception loans from paper entry are listed when past due, because the tool has not been returned. Test loans (`is_test`) are also shown in the desk list. Their exclusion from measures is separate.
- Assumption: renewal and loss behaviour can be tested with fixtures, so this story does not wait for the renewal story (US-028). No earlier story in the epics checked was seen to create `POST /loans/{id}/loss`; confirm which story owns it.
