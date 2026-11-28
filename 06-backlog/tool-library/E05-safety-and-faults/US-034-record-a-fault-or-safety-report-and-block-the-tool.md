---
id: US-034
title: Record a fault or safety report and block the tool
epic: E05
traces_to: [BR-006, BR-008, NFR-005]
depends_on: [US-001, US-005, US-007, US-019, US-020, US-029, US-066]
components: [Safety Module, Availability Engine, Reservation Module, Audit Module, Web Client, Localisation Module, /api/tools/{id}/reports, SafetyReport, ToolStatusEvent, ReservationFlag, Tool, Reservation, Allocation, Loan, Member, AuditEvent, IdempotencyKey]
creates: [Safety Module, /api/tools/{id}/reports, SafetyReport, ToolStatusEvent, ReservationFlag]
priority: Must
estimate: XL
status: Draft
---

# US-034: Record a fault or safety report and block the tool

**As a** volunteer, **I want** to record a fault or safety report from any channel and block the tool, **so that** it cannot be reserved or checked out.

## Acceptance Criteria
- [ ] Given a volunteer has a report received through any supported channel, when they save its kind, channel and description with a status of broken, under repair or unsafe, then one transaction under the tool lock saves the report, block, status event, reservation flags and audit event. Success is shown only after commit, with a list of the affected reservations.
- [ ] Given a tool has been blocked, when anyone tries to reserve or check it out, including in a request made at the same time as the report, then no allocation or loan is committed after the block. If an allocation commits first and is an affected reservation, the block flags it.
- [ ] Given a volunteer records a safety report without a block status, when they submit it, then it is rejected, nothing is saved and the screen says the tool is not blocked. A fault report without a block status is saved without blocking the tool.
- [ ] Given the save fails or times out, when the volunteer sees the result, then no success is shown and they are told to treat the tool as **not blocked** and follow the paper safety hold. The entered data is kept, and a retry with the same idempotency key creates no second report.
- [ ] Given the tool is on loan, when it is blocked, then it stays recorded as on loan and is also blocked, and the volunteer is prompted to warn the current borrower.
- [ ] Given a report has been saved, when its history is read or a change to its status events is attempted, then each report and status change shows who recorded it and when, the application database role cannot edit or delete status events, and members are refused read access.

## Technical Notes
- `POST /api/tools/{id}/reports` takes `ReportCreate` (kind, channel, description, block_status) and requires CSRF protection and `Idempotency-Key`. `GET` is for volunteers and administrators.
- `SafetyReport` keeps event time and entry time. `Tool.block_status` holds the current block. `ToolStatusEvent` records `blocked`.
- The Safety Module blocks through the Availability Engine, which locks the `Tool` row before reading availability. Future affected reservations get a `ReservationFlag` with reason `blocked`. They are not cancelled, and their allocations are kept.
- The report and block must be callable inside another module's transaction, so that check-in can apply them with the return.
- The form warns that it is not an emergency channel and asks for no health details. All text is in Spanish and Catalan. Report descriptions must not appear in logs or `AuditEvent` details.
- "Available" must never be presented as safe, inspected or certified.

## Tasks
- [ ] Add migrations for `SafetyReport`, `ToolStatusEvent` and `ReservationFlag`, including constraints, the one-open-flag index and database role grants.
- [ ] Implement the Safety Module transaction with the Availability Engine tool lock, `Tool.block_status`, status event and `AuditEvent`.
- [ ] Flag affected `Reservation` records in `ReservationFlag` through the Reservation Module, and identify any open `Loan`.
- [ ] Add `GET` and `POST /api/tools/{id}/reports` with role checks, validation, CSRF and `IdempotencyKey` handling.
- [ ] Build the Web Client report form with its warnings, affected-reservation list, borrower prompt and unconfirmed-save message, using the Localisation Module.
- [ ] Add PostgreSQL tests for reservation and check-out races, rollback, idempotent retry, immutability and role access.

## Open Questions
- Split needed (estimate XL). Suggested slices, each retaining this story's trace: (a) tables, atomic block, API and race tests; (b) reservation flags, the on-loan prompt and the Web Client. Do not release (a) for use without (b). The story map needs agreement before new IDs are created.
- Assumption: this story creates `ReservationFlag`, based on the design's build step "Safety Module and basic reservation flags". Earlier-numbered stories also need flags (member eligibility, tool retirement and reservation handling). If one of them already creates it, move it out of `creates`, add the dependency and check for cycles. Stories that reuse it must depend on this one if it stays here.
- Assumption: `Reservation` comes from US-020 and `Loan` from US-029. This puts US-020 before safety blocking, unlike the suggested build order. Confirm which stories create these tables.
- Assumption: `IdempotencyKey`, the Audit Module and the shared application foundation already exist through the listed dependencies. Confirm which stories create them.
- Assumption: US-031 depends on this story and connects the damaged-return report to check-in in the same transaction. If US-031 does not cover this, it needs a separate task after both stories.
- The design says the Restore Ledger Store also records safety blocks, and that a block commits even if the off-host write fails. Assumption: the ledger write and replay are added by the story that builds the ledger, or by US-067. That owner must be confirmed, and the work finished before real use.
- It is not settled which block status applies when a tool has several reports with different statuses. Assumption pending confirmation: the tool stays blocked and shows the latest selected status, and all earlier statuses remain in the history. A later fault report without a status does not clear the block.
- It is not settled how to record that the current borrower was warned. `WarningRecord` requires a reservation flag, so this story only shows the prompt.
- Corrections to reports and status events are new entries. Assumption: they are made through US-044, not this story.
