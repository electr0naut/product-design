---
id: US-018
title: See a tool's availability by date
epic: E03
traces_to: [BR-004, NFR-001, NFR-002]
depends_on: [US-002, US-007, US-017, US-019]
components: [Availability Engine, Web Client, API Application, /api/tools/{id}/availability, Tool, Allocation]
creates: [/api/tools/{id}/availability]
priority: Must
estimate: M
status: Draft
---

# US-018: See a tool's availability by date

**As a** member, **I want** to see a tool's availability by date without other people's identities, **so that** I can choose when to borrow it.

## Acceptance Criteria
- [ ] Given a signed-in member viewing a tool, when they open its availability for a date range, then each date is shown as available, allocated or unavailable, using the lending point's time zone
- [ ] Given another person has an allocation for the tool, when the member reads availability from the screen or the API, then the response holds no name, member ID, loan ID or reservation ID
- [ ] Given a tool that is blocked, retired or lacking complete safety text, when availability is read, then no date is shown as available
- [ ] Given a range where `to` is before `from` or more than 90 days after it, a malformed date, an unknown tool or no valid session, when availability is requested, then the request is refused with a problem response and no availability data
- [ ] Given any availability result, when it is displayed, then states use text as well as colour, and no wording or icon suggests that an available tool is safe, inspected or certified
- [ ] Given the NFR-001 test conditions, when availability is loaded, then the 95th percentile from user action to a usable result is under 2 s

## Technical Notes
- `GET /api/tools/{id}/availability?from=&to=` returns the `Availability` schema: `tool_id` and a list of `date` and `state`.
- Only the Availability Engine decides availability. It reads from the database with a fixed number of queries, and nothing is cached.
- Allocation periods are half-open date ranges, `[start, due_date + 1)`.
- The 90-day limit is a query limit, not a lending rule.

## Tasks
- [ ] Add the date-range availability read to the Availability Engine, using `Tool` state and active `Allocation` records
- [ ] Add `GET /api/tools/{id}/availability` with range validation and the identity-free response schema
- [ ] Build the phone-first availability view in the Web Client, with accessible text states and error and retry handling
- [ ] Add tests for identity leakage, date boundaries, time zone handling and unauthorised access
- [ ] Add a performance test with the NFR-001 data volume and check that the query count is fixed

## Open Questions
- Overdue loans and open conflicts need `Loan` and `ConflictRecord`, which later stories create. Assumption: the stories that introduce them (E04 and E09) add these checks to the Availability Engine, with tests that this endpoint shows the tool as unavailable. This story alone does not cover them.
- The design does not define exactly when a date is `allocated` rather than `unavailable`. Assumption: `allocated` means an active allocation covers the date, and `unavailable` covers all other refusal reasons. The member is not told the reason.
- Assumption: past dates are not offered for selection.
- Assumption: the member's own reservation shows as `allocated`, like any other.
- Assumption: before lending rules are set, availability can still be read, but reserving is disabled (US-020).
