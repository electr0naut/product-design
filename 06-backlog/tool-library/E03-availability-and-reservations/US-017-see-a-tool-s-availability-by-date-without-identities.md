---
id: US-017
title: See a tool's availability by date without identities
epic: E03
traces_to: [BR-009, BR-011, NFR-001, NFR-010]
depends_on: [US-002, US-007, US-008, US-016, US-018]
components: [AllocationEngine, Catalogue, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /tools, GET /tools/{id}, "GET /tools/{id}/availability", Tool, LendingPoint, LendingRuleVersion, Reservation, ReservationIssue, Allocation, Loan, ToolBlock]
creates: ["GET /tools/{id}/availability", Reservation, ReservationIssue, Allocation, Loan, ToolBlock]
priority: Must
estimate: L
status: Draft
---

# US-017: See a tool's availability by date without identities

**As a** member, **I want** to see a tool's availability by date without seeing who has it, **so that** I can plan while others stay private.

## Acceptance Criteria
- [ ] Given a tool with a live allocation, when a member requests a date range, then each date is shown only as `available` or `unavailable`. Both the start and end dates of the allocation are unavailable, and released allocations do not count.
- [ ] Given a tool with any open block, an open overdue loan or a retired state, when its availability is read, then no requested date is `available`. Overdue status is calculated from the lending point's local date at request time, without a scheduled job.
- [ ] Given a tool with any open block, when it appears in the catalogue or on its tool page, then the block is shown prominently without colour alone. "Available" is never worded or styled to mean safe, inspected or certified.
- [ ] Given allocations belonging to other people, when a member inspects the availability or tool response, then it contains no names, member or account IDs, reservation or loan IDs, or reason that identifies a person.
- [ ] Given a range whose end is before its start, or is more than 92 days after it, when availability is requested, then the server returns 400. An unknown tool returns 404.
- [ ] Given the lending point's time zone and a daylight-saving change day, when availability is read near midnight, then each local date appears exactly once with the correct status. Under the NFR-001 test conditions, 95% of availability pages are usable in under 2 s.

## Technical Notes
- Endpoint: `GET /api/v1/tools/{id}/availability?from=&to=`. `to` is inclusive.
- Availability is derived by `AllocationEngine` from `Allocation`, `Tool.state`, open `ToolBlock` rows and open overdue `Loan` rows. There is no editable "available" field, and availability is never cached.
- Allocation periods are `[start, end + 1 day)` in local dates. Dates use `LendingPoint.timezone`.
- This is the earliest story that needs the booking tables. Its migration creates `Reservation`, `ReservationIssue`, `Allocation`, `Loan` and `ToolBlock` as modelled in the design. `Reservation` references `LendingRuleVersion` from US-018.
- US-019 adds the exclusion constraint and the `guard_allocation` trigger. No story may write allocations before then.
- Tests create rows with fixtures, because the booking, loan and block workflows do not exist yet.

## Tasks
- [ ] Add the `PrimaryDatabase` migration for `Reservation`, `Loan` and `Allocation`, with their checks and indexes.
- [ ] Add the `PrimaryDatabase` migration for `ReservationIssue` and `ToolBlock`, with their checks and partial indexes.
- [ ] Implement the `AllocationEngine` availability query, with tests for date boundaries, blocks, overdue loans, retired tools and daylight-saving days.
- [ ] Add `GET /tools/{id}/availability` in `ApiService` with range validation, `no-store`, session checks and identity-leak tests.
- [ ] Add the derived `blocked` value to `GET /tools` and `GET /tools/{id}` in `Catalogue`.
- [ ] Build the date availability view and block indicators in `WebClient`, with accessible labels and `Localisation` keys.
- [ ] Measure `GET /tools/{id}/availability` and its `WebClient` page under the proposed load, checking query plans.

## Open Questions
- Backlog ownership assumption: this story creates `Loan` and `ToolBlock` as well as the booking tables, because availability needs them first. E04 and E05 stories, including US-023 and US-032, must depend on this story where they use these tables and must not list them under `creates`.
- Assumption: `ToolBlock.safety_report_id` gets its foreign key in the E05 story that creates `SafetyReport`. `Allocation.exception_id` gets its foreign key in the E08 story that creates `ReconciliationException`. Until then, the columns and checks exist without those references.
- The US-009 note assumes other stories create these tables. Its note needs updating. Its dependency on US-019 reaches this story.
- Assumption: past dates show as unavailable. Whether dates beyond the advance booking limit, or closed days, should also show as unavailable is not settled.
- The design makes all dates unavailable while a loan is overdue. Discovery must confirm this rule.
- This is a large L. If it does not fit in 3 days, split the booking schema from the availability endpoint and views. That would need a new story ID in the PRD.
