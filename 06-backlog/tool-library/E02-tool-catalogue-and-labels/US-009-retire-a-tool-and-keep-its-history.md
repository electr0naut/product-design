---
id: US-009
title: Retire a tool and keep its history
epic: E02
traces_to: [BR-001]
depends_on: [US-002, US-003, US-007, US-008, US-019, US-023, US-025, US-032]
components: [Catalogue, AllocationEngine, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, PATCH /tools/{id}, Tool, Label, Loan, Reservation, ReservationIssue, Allocation, AuditEvent]
creates: []
priority: Must
estimate: M
status: Draft
---

# US-009: Retire a tool and keep its history

**As a** volunteer, **I want** to retire a tool without deleting its history, **so that** it can no longer be lent.

## Acceptance Criteria
- [ ] Given an active tool with no open loan, when a volunteer or coordinator retires it with the current `version`, then its state becomes `retired` and an audit event is saved. Its loan, condition, reservation and label records remain.
- [ ] Given a retired tool, when anyone tries to reserve it, check it out or expand a claim on it, then the server refuses with `tool_retired`.
- [ ] Given a tool with future reservations, when it is retired, then each affected reservation gets an open `retired` issue in the same transaction. None is silently cancelled, and none authorises check-out.
- [ ] Given a tool with an open loan, including an overdue loan or a lost tool with no recorded loss, when staff try to retire it, then the server refuses with a specific reason and changes nothing. After the return is recorded, retirement can succeed.
- [ ] Given a retirement and a check-out or reservation sent at the same time, when both are processed, then they run one after the other under the tool lock. The tool never ends up retired with a new open loan, and any reservation saved first is flagged.
- [ ] Given a retired tool's label code, when staff try to assign it to another tool, then the server refuses it.

## Technical Notes
- `PATCH /tools/{id}` with `state: retired` and `version`. `Catalogue` calls the `AllocationEngine` service, which is the only writer of `Allocation` and `ReservationIssue`.
- Lock the `Tool` row with `FOR NO KEY UPDATE`. The state change, issues and `AuditEvent` commit together.
- Retirement does not change `Allocation` rows. The `guard_allocation` trigger refuses new or expanded claims on a tool that is not active. Returns, cancellations and narrowing still pass.
- There is no delete operation. History views are US-039.

## Tasks
- [ ] Extend `PATCH /tools/{id}` in `Catalogue` and `ApiService` with the retirement transition, open-loan refusal, versioning and `AuditEvent`.
- [ ] Add an `AllocationEngine` operation that flags a retiring tool's reservations with `ReservationIssue` inside the same transaction.
- [ ] Add PostgreSQL tests for retirement racing reservation and check-out, `tool_retired` refusals and label reuse.
- [ ] Add the retire action, confirmation, refusal reasons and retired status in `WebClient`, with `Localisation` keys and without relying on colour alone.

## Open Questions
- This is a Must story in E02, but it cannot be finished until loans, returns, reservations and blocks exist. Schedule it after US-032 and US-025.
- Assumption: US-019 creates `AllocationEngine`, `Reservation` and `Allocation` (with its guard), US-023 creates `Loan`, and an earlier flagging story, taken here to be US-032, creates `ReservationIssue`. Confirm this when E03 to E05 declare what they create, and update `depends_on` if ownership differs.
- Recording a loss (`POST /loans/{id}/loss`) retires the tool in the design, but no E02 story owns that endpoint. It needs an owner in another epic, and that path should reuse this retirement operation.
- Assumption: retirement cannot be reversed, because `ToolPatch` allows only `retired`. A mistaken retirement has no defined correction route.
- Assumption: the retired tool's label stays linked to it and is never freed.
- Assumption: no retirement reason is required, and open blocks stay on record without being released.
- The refusal code for an open loan is not named in the design. Assumption: `tool_not_returned`.
