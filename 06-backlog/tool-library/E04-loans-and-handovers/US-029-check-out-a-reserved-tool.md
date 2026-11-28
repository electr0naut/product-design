---
id: US-029
title: Check out a reserved tool
epic: E04
traces_to: [BR-006, BR-007, NFR-001, NFR-013]
depends_on: [US-001, US-005, US-019, US-020, US-026, US-028, US-030, US-066]
components: [Web Client, Lending Module, Availability Engine, Reservation Module, Loan Text Module, Audit Module, Localisation Module, /api/loans, /api/reservations, /api/acknowledgements, Loan, Reservation, Allocation, ConditionRecord, Acknowledgement]
creates: []
priority: Must
estimate: M
status: Draft
---

# US-029: Check out a reserved tool

**As a** volunteer, **I want** to check out a reserved tool with its starting condition and due date, **so that** the loan is attributable.

## Acceptance Criteria
- [ ] Given an active reservation due for collection, an eligible borrower and a current unused acknowledgement for that person and tool, when the volunteer records the starting condition and confirms the due date, then one `reservation` loan is saved with borrower, linked reservation, due date, event and entry times and recording volunteer. The reservation becomes `collected`, its existing allocation is linked to the loan, and the condition and audit event commit in the same transaction.
- [ ] Given no condition has been chosen, when the volunteer tries to confirm, then check-out is refused. Neither "no issue" nor "issue" is preselected.
- [ ] Given the tool is blocked, retired, lacks complete safety text, has an open conflict, has an overdue loan or has any open loan, when check-out is attempted, then it is refused with the reason and nothing is recorded.
- [ ] Given a reservation that is cancelled, closed or already collected, a borrower or tool that does not match it, or a borrower who is ineligible or excluded by privacy state, when check-out is attempted, then no loan is created.
- [ ] Given a missing, used, mismatched or outdated acknowledgement, when check-out is attempted, then it is refused (`acknowledgement_stale` for outdated text), the entered details are kept and the borrower is asked to acknowledge again.
- [ ] Given repeated confirmations or a timeout retried with the same `Idempotency-Key`, when the server processes them, then only one loan exists. Success appears only after commit, and an unconfirmed save is never shown as successful.

## Technical Notes
- **`/api/loans`:** `POST` with `CheckoutCreate`: `source=reservation` and `reservation_id` are both required.
- **`/api/reservations`:** the volunteer finds the active reservation for the selected tool.
- **Availability Engine:** locks the `Tool` row first and is the only writer of `Allocation`. It reuses the reservation's allocation. Any change of dates must still pass `ex_allocation_overlap`. SQLSTATE `23P01` becomes `409 allocation_conflict`.
- **Entities:** the reservation status change, `Loan`, `ConditionRecord`, `Allocation` link and audit event commit together. `loan.reservation_id` and `loan.acknowledgement_id` are unique.
- **Performance:** NFR-001 needs a p95 under 3 s from action to confirmed save under the design's test conditions (server write budget p95 under 500 ms). NFR-013 needs a median handover under 30 s and no more than 15 s slower than the current method.

## Tasks
- [ ] Extend the Lending Module and `/api/loans` with the reservation path, validating reservation, tool, borrower, eligibility and acknowledgement.
- [ ] Extend the Availability Engine to turn a reservation's `Allocation` into the loan's allocation under the tool lock, excluding that reservation from its own conflict check.
- [ ] Add or verify the `Loan` to `Reservation` foreign key and uniqueness in a migration, and set the reservation to `collected` in the check-out transaction.
- [ ] Add the reservation selection path to the Web Client check-out screen, reusing acknowledgement, condition and due date steps, with Localisation Module strings.
- [ ] Add PostgreSQL tests for concurrent check-outs, cancel-versus-check-out and block-versus-check-out races, retries and every refusal.
- [ ] Measure save time under the NFR-001 test definition and time the handover on a phone.

## Open Questions
- Assumption: US-030 is built first and creates the shared check-out (`Loan`, `ConditionRecord`, Lending Module, `/api/loans`), following the design's order of handovers before reservations. If the volunteer-only re-scope removes reservations, this story can be removed without affecting walk-ins.
- Assumption: US-019 creates the Availability Engine and `Allocation`, and US-020 creates the Reservation Module, `Reservation` and `/api/reservations`, including a volunteer's read access. If US-019 or another story creates any of these, update `depends_on`.
- Early collection, late collection within the window and collection after it are not settled. Assumption: only the configured collection window allows this path. The design proposes that late collection does not move the due date.
- It is not settled whether the volunteer can change the reserved due date at check-out. Assumption: the reserved due date is shown and kept. Changes are not included.
- The PRD does not say whether open reservation flags (for example `missed` or `ineligible`) block check-out when the condition behind them no longer applies. Assumption: current eligibility and availability decide, and flags stay open until a volunteer resolves them.
- It is not settled whether a starting condition of "issue" requires a note, prevents the loan or prompts a fault report. Assumption: the note is optional and the loan is allowed unless the tool is blocked.
- The 30 s boundary, including whether acknowledgement counts, is undefined.
