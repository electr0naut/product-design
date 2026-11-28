---
id: US-032
title: View recorded tool locations for weekly reconciliation
epic: E04
traces_to: [BR-007, BR-014]
depends_on: [US-001, US-007, US-019, US-030, US-031, US-034, US-066]
components: [Web Client, Lending Module, Availability Engine, Localisation Module, /api/inventory/reconciliation, Tool, Loan, Allocation]
creates: [/api/inventory/reconciliation]
priority: Should
estimate: S
status: Draft
---

# US-032: View recorded tool locations for weekly reconciliation

**As a** volunteer, **I want** a list showing where each tool is recorded as being, **so that** I can reconcile it against the shelves each week.

## Acceptance Criteria
- [ ] Given active tools, when a volunteer opens the list, then each appears once with name, label code and whether it is recorded as on loan or not on loan. A tool on loan shows borrower name and due date, and no contact details.
- [ ] Given a tool that is overdue or blocked, including one blocked while on loan, when the list is shown, then every applicable state appears in text and the tool stays recorded as on loan until it is returned.
- [ ] Given a check-out or check-in has been confirmed, when the list is refreshed, then it shows the new recorded state.
- [ ] Given more tools than one page holds, when the volunteer moves through the pages with unchanged data, then every active tool can be reached without omissions or duplicates.
- [ ] Given a member or a signed-out user, when they request the list, then access is refused and no loan or borrower data is returned.
- [ ] Given the list cannot be loaded, when the request fails, then an error and retry option appear, and a partial or earlier result is not presented as the current record.

## Technical Notes
- **`/api/inventory/reconciliation`:** `GET`, volunteer access, cursor pagination (50 by default, 100 at most), `Cache-Control: no-store`.
- **Lending Module:** builds the list from `Tool`, open `Loan` records and Availability Engine state. Overdue status is calculated at read time in the lending point's time zone.
- **Privacy:** privacy-state rules in the shared query functions apply to borrower names.
- **Wording:** the list shows what is recorded. It does not claim where a tool physically is or that it is safe.
- This list is not the outage copy. That is US-063.

## Tasks
- [ ] Add the reconciliation query to the Lending Module, with state calculation, privacy filtering and stable pagination.
- [ ] Add `GET /api/inventory/reconciliation` with its response schema and role checks.
- [ ] Build the phone-first Web Client list with text states and Spanish and Catalan strings.
- [ ] Add tests for states, overdue date boundaries, pagination, privacy states and role access.

## Open Questions
- "Where a tool is recorded as being" is not defined, and the design has no shelf or storage location. Assumption: it means on loan or not on loan, with "not on loan" expected at the lending point. Blocked tools have no separate physical location.
- It is not settled whether retired tools appear. Assumption: they are excluded.
- It is not settled whether reservations or open conflicts appear. Assumption: reservations are omitted. If conflict records exist, an affected tool is marked as having an unresolved conflict so its recorded location is not trusted.
- Recording weekly check results, filtering, printing and export are not specified and are not included. The weekly check follows the manual method (T-13).
- It is not settled whether any approved volunteer may see borrower names here, or whether this needs `view_records`. Assumption: volunteer access, as the design states. How restricted or blocked borrowers appear depends on the controller's decision. Assumption: the name is hidden while the tool still shows as on loan.
