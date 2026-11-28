---
id: US-009
title: Retire a tool and keep its history
epic: E02
traces_to: [BR-001]
depends_on: [US-008, US-019, US-023]
components: [Catalogue, AllocationEngine, WebClient, PrimaryDatabase, PATCH /tools/{id}, Tool, Label, Loan, Allocation, Reservation, ReservationIssue, AuditEvent]
priority: Must
estimate: M
status: Draft
---

# US-009: Retire a tool and keep its history

**As a** volunteer, **I want** to retire a tool without deleting its history, **so that** it can no longer be lent.

## Acceptance Criteria
- [ ] Given an active tool with no open loan, when a volunteer or coordinator confirms retirement using the current `version`, then the tool becomes retired, its record, label links and past records remain and the retirement is audited.
- [ ] Given a retired tool, when anyone tries to reserve it, check it out or extend a claim on it, then the server refuses the request, including a direct allocation write that gains a claim.
- [ ] Given a tool with an open loan, including an overdue loan or an unresolved lost tool, when a volunteer tries to retire it, then retirement is refused with the reason and nothing changes.
- [ ] Given an active tool with current or future reservations and no open loan, when it is retired, then each affected reservation is kept, gets an open `retired` issue and cannot be checked out. Staff can still cancel it.
- [ ] Given a retirement and a reservation or check-out for the same tool submitted at the same time, when both are processed, then either retirement is refused because a loan now exists, or the tool is retired and no unflagged reservation or new loan remains.
- [ ] Given a retired tool's label code, when someone tries to assign it to another tool, then the assignment is refused.

## Technical Notes
- `PATCH /tools/{id}` with `state: retired` is the only state change in `ToolPatch`.
- `AllocationEngine` is the only writer of `ReservationIssue`. `Catalogue` calls it through its service interface. The state change, issues and `AuditEvent` commit in one transaction.
- Lock the `Tool` row with `FOR NO KEY UPDATE`. Any path that also locks `Member` must keep the order `Member`, then `Tool`.
- The `guard_allocation` trigger refuses new or expanded claims on a retired tool. Releasing or narrowing a claim still passes.
- No `Tool`, `Label`, `Loan` or `Reservation` row is deleted.

## Tasks
- [ ] Add the retirement service in `Catalogue` and `PATCH /tools/{id}`, with the open-loan check, version check, tool lock and `AuditEvent`.
- [ ] Add an `AllocationEngine` service method that creates `retired` `ReservationIssue` rows for affected reservations in the same transaction.
- [ ] Add the retire confirmation, refusal reasons and retired state to the `WebClient` tool screens.
- [ ] Add integration tests for open and overdue loans, flagged reservations, label reuse and direct `Allocation` writes against a retired tool.
- [ ] Add concurrency tests racing retirement against reservation and check-out in `AllocationEngine`.

## Open Questions
- This Must story depends on reservations (US-019) and loans (US-023), so it can only be finished after parts of E03 and E04. Walk-in loans (US-024) use the same `Loan` data and should be covered by regression tests when delivered.
- No story in the PRD story map clearly owns `POST /loans/{id}/loss`, where recording a loss also retires the tool. Assumption: it is outside this story and must be assigned before real lending.
- `ToolPatch` offers no way to reverse a retirement. Assumption: retirement is final in v1. Confirm how a mistaken retirement or a lost tool that is found is handled.
- Assumption: a retired tool's label stays `assigned` to it, so scanning or typing the code identifies the retired tool.
- Assumption: no retirement reason is collected, because the API has no field for one.
- The PRD does not say how members with a flagged reservation are told. Assumption: a volunteer follows up through the US-022 queue.
