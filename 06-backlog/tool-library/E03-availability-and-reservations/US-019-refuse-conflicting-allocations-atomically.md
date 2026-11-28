---
id: US-019
title: Refuse conflicting allocations atomically
epic: E03
traces_to: [BR-006, NFR-001]
depends_on: [US-001, US-005, US-007, US-016]
components: [Availability Engine, PostgreSQL Database, API Application, Tool, Member, LendingRules, Allocation, Reservation, ReservationFlag]
creates: [Availability Engine, Allocation, Reservation, ReservationFlag]
priority: Must
estimate: L
status: Draft
---

# US-019: Refuse conflicting allocations atomically

**As a** volunteer, **I want** conflicting allocations refused even when requests arrive at the same time, **so that** one tool is never promised to two people.

## Acceptance Criteria
- [ ] Given an available tool, when two or more concurrent transactions request overlapping periods through the Availability Engine, then exactly one commits and each other one gets `409 allocation_conflict` without leaving a partial reservation or allocation
- [ ] Given an active allocation, when a period starting the day after its due date is requested, then it is accepted, and a period that includes the due date is refused
- [ ] Given a tool that is retired, blocked or lacking complete safety text, when an allocation is requested, then it is refused and nothing is saved
- [ ] Given an allocation has been released, when another period overlapping it is requested and nothing else prevents it, then it is accepted
- [ ] Given a lock timeout, statement timeout or failed commit, when an allocation is requested, then success is never returned and no partial record remains
- [ ] Given the NFR-001 load with deliberate contention, when allocation saves are measured at the engine level, then the 95th percentile stays within the 500 ms server write budget, which supports the 3 s user target

## Technical Notes
- The Availability Engine is the only code that creates or changes allocations. It locks the `Tool` row with `SELECT … FOR UPDATE` before reading availability, under `READ COMMITTED`. Several tools are locked in ID order, and a tool is locked before any member row.
- The exclusion constraint `ex_allocation_overlap` covers active allocations and needs `btree_gist`. SQLSTATE `23P01` maps to `409 allocation_conflict`.
- Periods are half-open, `[start, due_date + 1)`, in the lending point's time zone from `LendingRules`.
- The constraint alone does not enforce blocks or safety text. The engine checks them under the lock.
- This story has no endpoint of its own. Reservation, loan and safety stories call the engine's service interface.

## Tasks
- [ ] Add migrations and models for `Reservation`, `Allocation` and `ReservationFlag`, including `btree_gist`, `ex_allocation_overlap`, `uq_open_flag` and role grants
- [ ] Implement the Availability Engine's allocate operation with tool locking, period construction and refusal checks for retired, blocked and incomplete safety text
- [ ] Implement the engine's release operation
- [ ] Map `23P01` and lock or statement timeouts to problem responses in the API Application
- [ ] Add integration tests on real PostgreSQL for concurrent requests, adjacent dates, refusal states and rollback
- [ ] Add a contention load test for allocation writes and run the concurrency tests in CI

## Open Questions
- Assumption: this story creates `Reservation` and `ReservationFlag` as well as `Allocation`. `Allocation` references `Reservation`, and safety and eligibility stories need flags before the flag screen (US-023) exists.
- `Allocation.loan_id` references `Loan`, which does not exist yet. Assumption: the E04 story that creates `Loan` adds that column and foreign key and widens `ck_owner`. Until then, each allocation needs a reservation.
- Open loans, overdue loans and open conflicts cannot be checked until `Loan` and `ConflictRecord` exist. Assumption: the E04 and E09 stories add these refusals inside this engine and extend the concurrency tests, including walk-in against reservation. BR-006 is not fully met until then.
- Safety-block and release race tests are assumed to belong to the E05 stories.
- The NFR-001 3 s target is end to end. It must be verified again in the reservation, check-out and check-in stories.
