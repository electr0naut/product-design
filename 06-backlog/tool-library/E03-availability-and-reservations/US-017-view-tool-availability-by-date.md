---
id: US-017
title: View tool availability by date
epic: E03
traces_to: [BR-009, BR-011, NFR-001, NFR-010]
depends_on: [US-016]
components: [WebClient, ApiService, AllocationEngine, EG-Tools, "GET /tools/{id}/availability", Allocation, Reservation, Loan, ToolBlock, ReconciliationException, Tool, LendingPoint]
priority: Must
estimate: L
status: Draft
---

# US-017: View tool availability by date

**As a** member, **I want** to see a tool's availability by date without seeing who has it, **so that** I can plan while others stay private.

## Acceptance Criteria
- [ ] Given an active, unblocked tool with a live allocation for some dates, when a signed-in member views a range that includes them, then each day shows only "available" or "unavailable". Both the start and end dates of a booking are unavailable, using the lending point's local dates.
- [ ] Given other people hold or have reserved the tool, when a member views availability, then neither the screen nor the API response contains any name, member ID, reservation ID, loan ID or reason that identifies them.
- [ ] Given a tool has an open loan whose due date is before today's local date, when a member views availability, then every requested date is unavailable. This applies even if no scheduled job has run.
- [ ] Given a tool is blocked or retired, when its availability is requested, then no date is shown as available.
- [ ] Given a request with a missing date, an end before the start, or an end more than 92 days after the start, when it is sent, then the API returns 400. If loading fails, the screen shows an error and does not show any date as available.
- [ ] Given the proposed test data and test network, when availability pages are measured, then 95% are usable in under 2 s. The available and unavailable states can be told apart without colour and by screen reader.

## Technical Notes
- `AllocationEngine` serves `GET /tools/{id}/availability?from=&to=`. The response is the `Availability` schema, with `to` inclusive.
- Availability is derived from live `Allocation` rows (including non-enforced exception rows), open overdue `Loan` rows, open `ToolBlock` rows and `Tool.state`. It is never an editable field.
- `Allocation.period` is `[start, end + 1)` in local dates. "Today" uses `LendingPoint.timezone`.
- Availability is never cached.
- The exclusion constraint and guard trigger that protect writes are added in US-019.

## Tasks
- [ ] Add migrations for `Reservation` and `Allocation`, plus any missing columns or tables they reference or availability reads (`Loan`, `ToolBlock`, `ReconciliationException`), following the design's data models.
- [ ] Implement the availability calculation in `AllocationEngine`, with tests for inclusive dates, overdue loans, blocks, retirement, exception allocations, released allocations and daylight-saving days.
- [ ] Expose `GET /tools/{id}/availability` in `ApiService`, with range validation, session checks and tests for identity leakage.
- [ ] Build the accessible date availability view on the tool page in `WebClient`, including loading and error states.
- [ ] Run and record the NFR-001 availability page test with `EXPLAIN ANALYZE` checks on the test data.

## Open Questions
- Assumption: while a loan is overdue, all dates show as unavailable. This follows the design's rule that no new reservation is accepted for any date, which needs confirmation in Discovery.
- Assumption: past dates are not offered as available. How collection hours, closed weekdays or the advance booking limit affect this view is not settled. US-019 enforces the booking rules when saving.
- Assumption: this story creates the booking tables and only the minimum `Loan`, `ToolBlock` and `ReconciliationException` schema they need. E04, E05 and E08 own their behaviour. The Engineering Lead needs to confirm this ownership. Tests use fixtures until those stories exist.
- Assumption: `LendingPoint` and its time zone are set up at installation. If no earlier work creates them, this story needs a minimal migration and seed. The time zone value is set per site.
