---
id: US-019
title: Reserve an available tool from a phone
epic: E03
traces_to: [BR-010, BR-011, NFR-001, NFR-004, NFR-006]
depends_on: [US-002, US-003, US-005, US-006, US-007, US-008, US-017, US-018]
components: [AllocationEngine, MemberPrivacy, ApiService, IdentityAccess, JobRunner, WebClient, Localisation, PrimaryDatabase, POST /reservations, "GET /operations/{key}", GET /lending-rules, "GET /tools/{id}/availability", Account, Member, Tool, LendingRuleVersion, Reservation, ReservationIssue, Allocation, Loan, ToolBlock, IdempotencyRecord, Job, AuditEvent]
creates: [POST /reservations, "GET /operations/{key}", IdempotencyRecord]
priority: Must
estimate: XL
status: Draft
---

# US-019: Reserve an available tool from a phone

**As a** member, **I want** to reserve an available tool from my phone, **so that** it is held for my dates.

## Acceptance Criteria
- [ ] Given an eligible member and an available tool, when they choose dates, review the collection and return rules and confirm, then one reservation with origin `member` and its rule version, one live allocation and an audit event are saved together. A clear "Saved" result is shown.
- [ ] Given two overlapping requests for the same tool sent at the same time, when both are processed, then only one is saved. The other gets 409, is told the dates are no longer available and sees current availability. A direct database write of an overlapping live, enforced allocation is also refused.
- [ ] Given a blocked or retired tool, a tool with an overdue open loan (for any date), dates that conflict with an allocation or recorded exception, or a block applied while the request is in flight, when a reservation is attempted, then no new claim is accepted after the block or conflict is saved, and a specific reason is shown.
- [ ] Given a member who is ineligible or under a processing restriction, or dates in the past, ending before they start or breaking the loan period, advance or active-reservation limits, when they submit, then nothing is saved and the reason is shown. Simultaneous requests for different tools cannot exceed the active-reservation limit.
- [ ] Given a lost response, when the app checks the idempotency key or sends the same request again with it, then at most one reservation exists and a repeat returns the original result. The same key with a different payload returns 409. If the outcome cannot be checked, the app shows "Result unknown", not "Saved" or "Not saved".
- [ ] Given a member session, when the request names another member, then it is refused and nothing is saved.
- [ ] Given the NFR-001 test conditions, when reservations are saved, then the client-measured 95th percentile is under 3 s. In timed tests, a registered member's median reservation takes under 1 min.

## Technical Notes
- Endpoints: `POST /api/v1/reservations` and `GET /api/v1/operations/{key}` (own keys only, hosted by `ApiService`). The screen reads `GET /lending-rules` and `GET /tools/{id}/availability`.
- Allocation write order: reserve the idempotency key; lock `Member`, then `Tool`, with `FOR NO KEY UPDATE`; check permission, eligibility, restriction, tool state, blocks, loans and rules; write `Allocation`; then commit `Reservation`, `AuditEvent` and `IdempotencyRecord` in one transaction. A deadlocked transaction is retried once, safely.
- Add the `allocation_no_overlap` exclusion constraint and the `guard_allocation` trigger from `integrity.sql`. Add the database permission that stops the application role deleting `Allocation` rows.
- Eligibility is checked through the `MemberPrivacy` interface from US-006.
- `WebClient` always sends `Idempotency-Key` and keeps the key and operation type in `sessionStorage` until the result is known. Keys last 72 hours, and a `JobRunner` job removes expired ones.

## Tasks
- [ ] Add the `Allocation` exclusion constraint, trigger and delete restriction in `PrimaryDatabase`, with direct-write tests for blocks, retirement, overdue and open loans, exceptions and narrowing.
- [ ] Add `IdempotencyRecord` handling in `ApiService`, `GET /operations/{key}` and its expiry `Job` in `JobRunner`.
- [ ] Implement the `AllocationEngine` reserve operation with lock order, `MemberPrivacy` checks, lending-rule checks and reason codes.
- [ ] Add `POST /reservations` in `ApiService` with ownership checks, CSRF, error mapping and `AuditEvent`.
- [ ] Build the phone reservation flow in `WebClient`: dates, rules review, confirmation, the three result states, retry and `Localisation` keys.
- [ ] Add PostgreSQL concurrency tests for `AllocationEngine`: parallel reservations, booking limits, block racing reservation, overdue loans, cancelled allocations and daylight-saving days.
- [ ] Measure `POST /reservations` save time under load and run timed phone tests of the `WebClient` flow.

## Open Questions
- This is XL. Proposed split: (1) the `Allocation` constraint, trigger and database tests; (2) idempotency and operation status; (3) reservation rules, API, phone flow, concurrency and timing tests. Add the new story IDs to the PRD story map before splitting.
- NFR-006 cases for walk-in, renewal, collection and cancellation during check-out must be tested in the E04 stories. Cancellation release is tested in US-020, here with fixtures only.
- Assumption: the loan period limits the inclusive number of reserved days, the advance limit applies to the start date, and the active limit counts reservations with status `active`. Confirm these definitions.
- Assumption: collection hours are shown for review but do not restrict which dates can be chosen. Whether start or end dates must fall on open days, and whether same-day reservations are allowed after closing, is not settled.
- The design does not name all refusal codes or statuses. Assumption: ineligibility, restriction, rule and date conflicts return 409 with specific codes; invalid date input returns 400.
- The effect of a processing restriction is a design choice pending the controller's decision. US-044 owns setting it.
- `ReservationCreate` has no timing field. Assumption: this story checks NFR-004 by observation, and US-063 decides how pilot reservation times are collected.
- Backlog ownership assumption: this is the earliest story that needs `IdempotencyRecord` and `GET /operations/{key}`.
