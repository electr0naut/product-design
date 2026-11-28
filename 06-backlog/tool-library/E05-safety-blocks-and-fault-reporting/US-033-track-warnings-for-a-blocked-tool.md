---
id: US-033
title: Track warnings for a blocked tool
epic: E05
traces_to: [BR-012, BR-008]
depends_on: [US-005, US-019, US-023, US-032]
components: [WebClient, ApiService, SafetyControl, EG-Safety, GET /blocks/{id}/warnings, POST /blocks/{id}/warnings, GET /tools/{id}/blocks, ToolBlock, WarningTarget, WarningRecord, Member, Loan, Reservation, AuditEvent, IdempotencyRecord]
priority: Must
estimate: M
status: Draft
---

# US-033: Track warnings for a blocked tool

**As a** volunteer, **I want** to see who needs a warning about a blocked tool and record the outcome, **so that** no affected person is missed.

## Acceptance Criteria
- [ ] Given a tool with an open loan and active reservations, when it is blocked, then the warning list includes the current borrower and each person with an active reservation, including assisted members without email, with their recorded contact channel and all initially outstanding.
- [ ] Given a person is on the list, when staff record the method, outcome `warned` and the time, then a `WarningRecord` is saved with the recorder, and that target shows as complete.
- [ ] Given staff record `attempted` or `unreachable`, when the list is viewed again, then the attempt is in the history and the target is still outstanding. Being listed, or an automatic email, never completes it.
- [ ] Given a target's reservation is cancelled or loan returned after the block, when the list is viewed, then the target and its warning history remain.
- [ ] Given a member or a vendor support account without a suitable grant, when they request or record warnings, then access is refused and no identity or contact detail is returned.
- [ ] Given a warning record fails to save or its response is lost, when staff retry with the same idempotency key, then entered data is kept, the save state is clear, no duplicate record is created and the block is unaffected.

## Technical Notes
- `GET` and `POST /api/v1/blocks/{id}/warnings` (volunteer or coordinator). POST takes `target_id`, `method`, `outcome` (`warned`, `attempted`, `unreachable`) and `occurred_at`, with CSRF and an `Idempotency-Key`. The server must check that the target belongs to the block.
- `WarningTarget` is a snapshot holding `member_id`, `loan_id` and `reservation_id`. A collected reservation and its loan form one target. Several blocks each have their own targets.
- Snapshot creation hooks into the US-032 block service, so every caller (US-025, US-029, US-031) gets it.
- Restricted processing does not hide safety warnings from staff. Show only the member data needed to give the warning.
- Warnings can be made manually. `GET /tools/{id}/blocks` provides the way into each block's list.

## Tasks
- [ ] Add the `WarningTarget` and `WarningRecord` migration, including the uniqueness constraint.
- [ ] Create the target snapshot in the `SafetyControl` block service, with tests for loans (including overdue), reservations, collected reservations, several blocks and concurrent changes.
- [ ] Implement both warning endpoints in `ApiService`, with block-to-target checks, `AuditEvent` entries without names or contact data, idempotency and role tests.
- [ ] Build the `WebClient` warning list and record form, showing outstanding and completed targets in text, with contact limits for members without email, in Spanish and Catalan.

## Open Questions
- The design creates targets inside the check-in transaction, but also says warnings follow a safety report and their failure never undoes the block. Assumption: the snapshot is created reliably with the block, or by a job committed with it, and a snapshot failure never prevents the block. The engineering lead must choose before build. A list that is not ready must never appear as "nobody to warn".
- In a check-in with a block, the loan closes in the same action. Assumption: the returning borrower is not a "current borrower" and gets no target. The site should also decide whether earlier borrowers ever need a warning.
- Assumption: all active reservations are included, however far ahead, and cancelled, missed and returned records from before the block are not.
- If a later paper entry shows a loan or reservation involving an already blocked tool (US-049), the design does not say whether a target is added. Assumption: staff handle it through incident review until this is settled.
- The design has no endpoint listing outstanding warnings across all blocks, and release may hide a block from the working view. Assumption: staff reach lists through the tool's blocks, including released ones. Whether a cross-tool queue is needed to avoid missed people is open.
- Allowed `method` values, how quickly people must be warned and who escalates unreachable people are not settled. There is also no note field. Assumption: `method` is short text and the site's manual procedure covers escalation.
