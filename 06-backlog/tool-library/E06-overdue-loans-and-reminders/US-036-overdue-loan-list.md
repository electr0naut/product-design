---
id: US-036
title: Overdue loan list
epic: E06
traces_to: [BR-016, NFR-010]
depends_on: [US-023, US-024, US-025]
components: [Reminders, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /overdue-loans, Loan, Tool, Member, LendingPoint]
priority: Must
estimate: S
status: Draft
---

# US-036: Overdue loan list

**As a** volunteer, **I want** a list of overdue loans, **so that** I know which returns need attention.

## Acceptance Criteria
- [ ] Given open loans whose due date is before today in the lending point's time zone, when a volunteer or coordinator opens the overdue list, then each of those loans is listed with enough information to identify the tool, the borrower and the due date.
- [ ] Given a loan is due today, when the list is read before the local day ends, then the loan is not listed. It appears once the local date has passed the due date, including across clock change days, without depending on a scheduled job.
- [ ] Given a listed loan, when it is checked in or has a loss recorded, or its saved due date becomes today or later, then it is no longer on the list at the next read.
- [ ] Given a member or a signed-out user, when they request `GET /overdue-loans`, then access is refused (403 for the member, 401 when signed out) and no loan or borrower data is returned.
- [ ] Given more overdue loans than fit on one page, when a volunteer moves through the list on a phone, then cursor pagination reaches every item, and overdue status is not shown by colour alone.

## Technical Notes
- `Reminders` owns the overdue list. `GET /api/v1/overdue-loans` is for volunteers and coordinators, with a default page size of 25 and a maximum of 100.
- Overdue is derived and never stored. An open loan has no `returned_at` and no `loss_recorded_at`, and it is overdue when `due_date` is before the local date from `LendingPoint.timezone`.
- Use the partial index `ix_loan_due_open`.
- The staff response model shows only the member data needed for the desk task. The response uses `Cache-Control: no-store`.
- US-037 should reuse this overdue definition. The proposed cut-off at the end of the due date still needs confirmation against collection hours.

## Tasks
- [ ] Add the overdue query to `Reminders`, confirm `ix_loan_due_open` is in place, and test the local date boundary, clock change days, returned loans, recorded losses and changed due dates.
- [ ] Add `GET /overdue-loans` to `ApiService` with a staff response model, cursor pagination and role matrix tests through `IdentityAccess`.
- [ ] Build the mobile-first overdue list in `WebClient`, with `es` and `ca` keys in `Localisation`, a text label for overdue status, an empty state and a distinct load error.

## Open Questions
- Assumption: a loan becomes overdue after the end of its due date. This is PRD-proposed and must be confirmed against collection hours.
- Assumption: each row shows the tool name and short code, the member's name (or membership reference), the due date and the days overdue. The API defines only a generic page. Contact details are opened from the member record when needed.
- Assumption: the list is sorted by oldest due date first, with no filters in version 1.
- Assumption: open exception loans (`is_exception`) are listed if overdue. So are loans for lost tools until a coordinator records the loss.
- Assumption: vendor support gets no access to this list until it is settled whether the `loans` grant scope covers `GET /overdue-loans`.
