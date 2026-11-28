---
id: US-040
title: See all overdue loans with borrower and due date
epic: E06
traces_to: [BR-010, NFR-002]
depends_on: [US-001, US-005, US-007, US-016, US-029]
components: [Web Client, API Application, Lending Module, /api/loans/overdue, Loan, Member, Tool, LendingRules, UserAccount]
creates: [/api/loans/overdue]
priority: Must
estimate: M
status: Draft
---

# US-040: See all overdue loans with borrower and due date

**As a** volunteer, **I want** to see all overdue loans with borrower and due date, **so that** I can follow them up.

## Acceptance Criteria
- [ ] Given open loans whose due date has ended in the lending point's time zone, when a volunteer or administrator opens the overdue list, then every such loan the caller may see under its privacy state is shown with borrower, tool, tool code and due date, whether it began as a reservation or a walk-in, and further pages can be loaded
- [ ] Given an open loan due today, when the list is read just before and just after local midnight, including across a daylight saving change, then it is absent before midnight and listed as overdue after it, even if no scheduled job has run
- [ ] Given a loan with a recorded return, or an open loan not yet past its due date, when the list is read, then that loan is not shown
- [ ] Given a member, a signed-out visitor, a removed account or a session from another installation, when it calls `/api/loans/overdue`, then the request is refused and no borrower or loan data is returned
- [ ] Given the list cannot be loaded, when the volunteer opens it, then an error with a retry option is shown, and the screen does not say that there are no overdue loans

## Technical Notes
- `GET /api/loans/overdue` is in the Lending API. It is for volunteers, which includes administrators. Every administrator session must be MFA-verified. The design does not require the `view_records` permission for this endpoint.
- The Lending Module calculates overdue status at read time from `Loan.returned_at`, `Loan.due_date` and the `LendingRules` time zone. It does not rely on a stored flag or a job. Use the same overdue definition as the Availability Engine, so the two cannot disagree. The index `ix_loan_open_due` supports the query.
- Borrower data comes from `Member`. Apply privacy states through the shared query functions.
- Use cursor pagination (50 items by default, 100 at most) and `Cache-Control: no-store`. Keep borrower names out of logs.
- The Web Client screen is phone-first and shows the overdue state in text, not only colour.
- The design's response schema for this endpoint is a generic object. Define the typed contract before building and keep it in line with the OpenAPI specification.

## Tasks
- [ ] Define the typed response contract for `/api/loans/overdue` and update the OpenAPI specification
- [ ] Add the overdue query to the Lending Module, using `Loan`, `Member`, `Tool` and the `LendingRules` time zone, with tests for date boundaries and daylight saving
- [ ] Add `GET /api/loans/overdue` to the API Application with role checks, pagination, privacy-state filtering and no-store caching
- [ ] Add role, removed-account and cross-installation tests for the endpoint
- [ ] Build the overdue list screen in the Web Client with loading, empty and error states, using translation keys for its text

## Open Questions
- Assumption: a loan is overdue after the end of its due date in the lending point's time zone. This is a PRD proposal that needs confirmation.
- Assumption: if the time zone changes between `LendingRules` versions, the version currently in effect is used.
- The PRD and design do not say which restricted or blocked borrowers volunteers may see here, or what to show for them. The controller must decide. Assumption until then: `restricted` and `blocked` borrower identities are hidden, but the loan stays listed with its tool and due date. `erased` identities are never shown.
- The PRD requires only borrower and due date. Assumption: the list also shows tool name and code but no contact details. Confirm whether the contact channel should appear here.
- Assumption: the oldest due date is listed first. No filtering or sorting controls are included.
- Assumption: a removed person with an open overdue loan stays listed, subject to their privacy state.
- Assumption: US-029 creates `Loan` and the Lending Module, and US-001 creates the shared application foundation (Web Client, API Application, `UserAccount` and role checks). Confirm this when E01 and E04 are expanded.
- Returns are recorded in US-031. This story only needs to exclude loans with `returned_at` set, and can be tested with made-up data.
