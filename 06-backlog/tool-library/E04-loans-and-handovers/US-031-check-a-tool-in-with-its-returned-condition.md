---
id: US-031
title: Check a tool in with its returned condition
epic: E04
traces_to: [BR-007, NFR-001, NFR-005, NFR-013]
depends_on: [US-001, US-019, US-026, US-030, US-034, US-066]
components: [Web Client, Lending Module, Availability Engine, Safety Module, Audit Module, Localisation Module, /api/loans/{id}/return, /api/tools/{id}, Loan, ConditionRecord, Allocation, SafetyReport, ToolStatusEvent, ReservationFlag]
creates: [/api/loans/{id}/return]
priority: Must
estimate: L
status: Draft
---

# US-031: Check a tool in with its returned condition

**As a** volunteer, **I want** to check a tool in with its returned condition, **so that** the loan closes with a record of any issue or none.

## Acceptance Criteria
- [ ] Given a tool with an open loan, including an overdue one, when the volunteer selects "no issue" or "issue" and confirms, then the return event and entry times, volunteer, return condition, released allocation and audit event commit together. A loan for the same day is then possible if nothing else prevents it.
- [ ] Given no return condition has been chosen, when the volunteer tries to confirm, then the loan stays open. Neither option is preselected, and "no issue" takes one explicit tap.
- [ ] Given a damaged return, when the volunteer adds a report in the same flow with a status of broken, under repair or unsafe, then the return, report, block, status event, any reservation flags and audit events commit together, and the tool cannot be reserved or checked out. A safety report without a block status is refused.
- [ ] Given a return that includes a report or block and any part of the save fails, when the failure or timeout is shown, then no partial result is committed and the entered data is kept. Unless success is confirmed, the volunteer is told to treat the tool as **not blocked** and follow the paper safety hold.
- [ ] Given someone other than the borrower brings the tool back, when the volunteer adds a note and confirms, then the loan closes under its original borrower and the note is saved.
- [ ] Given a repeated confirmation or a second device returning the same loan, when the requests are processed, then there is only one return, return condition and report. A same-key retry gets the stored result, and a new request for a closed loan is refused.

## Technical Notes
- **`/api/loans/{id}/return`:** `POST` with `ReturnCreate` (`condition`, `condition_note`, `returned_by_other_note`, optional `report`). Volunteer access, with CSRF and `Idempotency-Key`.
- **Availability Engine:** locks the `Tool` row and sets the loan's `Allocation` to `released`.
- **Entities:** `Loan.returned_at`, `return_entered_at`, `return_by`, `return_note`; `ConditionRecord` with `stage=in`.
- **Safety Module:** the report and block are applied through its service in the same transaction, not through a second request.
- **Flags:** existing `ReservationFlag` records stay open until a volunteer resolves them.
- **Safety block durability:** the block must not wait for the Restore Ledger Store. Reuse US-034's blocking behaviour.
- **Free text:** notes warn against health details.
- **Performance:** NFR-001 needs a p95 under 3 s to confirmed save. NFR-013 needs a median under 30 s and no more than 15 s slower than the current method.

## Tasks
- [ ] Add return handling to the Lending Module: open-loan check, times, recorder, note, return `ConditionRecord` and Audit Module event.
- [ ] Add allocation release under the tool lock to the Availability Engine.
- [ ] Call the Safety Module's report and block service inside the return transaction, including its status event, reservation flags and warning prompts.
- [ ] Add `POST /api/loans/{id}/return` with the `ReturnCreate` schema, authorisation, CSRF and idempotency.
- [ ] Give the volunteer view of `/api/tools/{id}` the open loan needed to start a return, without exposing it in member responses.
- [ ] Build the Web Client check-in screen with explicit condition, other-person note, optional report and safety failure message, using Localisation Module strings.
- [ ] Add PostgreSQL tests for atomic rollback, double returns, return-versus-block races, overdue returns and role privacy, then measure save and handover times.

## Open Questions
- The design lists no endpoint for finding a tool's open loan. Assumption: the volunteer response from `/api/tools/{id}` includes the loan ID, borrower name and due date. This contract needs confirmation.
- Assumption: US-034 creates the Safety Module, `SafetyReport`, `ToolStatusEvent` and the blocking service, and does not depend on this story. `ReservationFlag` is assumed to exist through US-034 or its dependencies. If another story creates it, add that story to `depends_on`.
- The design says a return cancels pending reminders. `ReminderDelivery` does not exist at this point in the build order. Assumption: US-041 adds cancellation to this return transaction.
- It is not settled whether "issue" requires a note or a report. Assumption: both are optional. A fault report without a block status does not block, and the screen says the tool is not blocked.
- It is not settled whether a note is mandatory when someone else returns the tool. Assumption: the volunteer indicates this case by entering the note. Assumption: the note should not include the other person's identity unless the privacy review approves it.
- Correcting a mistaken return is handled by US-044. Backdated returns are handled by US-064.
