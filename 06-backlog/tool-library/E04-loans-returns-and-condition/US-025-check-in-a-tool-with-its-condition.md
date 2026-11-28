---
id: US-025
title: Check in a tool with its condition
epic: E04
traces_to: [BR-005, BR-015, NFR-001, NFR-004]
depends_on: [US-002, US-003, US-004, US-007, US-008, US-012, US-017, US-019, US-022, US-023, US-024]
components: [Lending, AllocationEngine, SafetyControl, Catalogue, ApiService, IdentityAccess, JobRunner, RecoveryLedger, WebClient, Localisation, PrimaryDatabase, GET /loans, "POST /loans/{id}/return", GET /tools, "GET /labels/{code}", "GET /operations/{key}", Tool, Member, LendingPoint, Reservation, ReservationIssue, Allocation, Loan, ConditionRecord, ToolBlock, SafetyReport, WarningTarget, IdempotencyRecord, Job, AuditEvent]
creates: [GET /loans, "POST /loans/{id}/return", SafetyControl, SafetyReport, WarningTarget]
priority: Must
estimate: XL
status: Draft
---

# US-025: Check in a tool with its condition

**As a** volunteer, **I want** to check in a tool with a "no issue" or noted condition result, **so that** its return and condition are recorded quickly.

## Acceptance Criteria
- [ ] Given a tool on loan, when a volunteer or coordinator selects it, records "no issue" or a noted condition and saves, then the return time, recorder, `in` condition record, allocation release and audit event are saved together. "No issue" takes one action and is not preselected. A missing result, or a noted issue without a note, is refused and the form data is kept.
- [ ] Given a safety concern at check-in, when the volunteer adds a block reason and saves, then the return, condition, block, any safety report, warning targets for affected reservations, reservation flags and allocation release are saved in one transaction. The tool is never available in between. If any part cannot be saved, the app clearly says nothing was saved and tells the volunteer to mark and withhold the tool and record the report on paper.
- [ ] Given an open loan that is overdue, or whose tool is blocked or retired, when it is returned, then the return is accepted. Existing blocks stay. After an early or on-time return with no other restriction, a same-day walk-in succeeds if no reservation conflicts.
- [ ] Given a stale `version`, an already returned loan or a repeat with the same idempotency key, when a return is sent, then a stale or second return gets 409 and a true repeat returns the original result. If the outcome cannot be checked, the app shows "Result unknown" and directs the volunteer to the paper fallback.
- [ ] Given a member session, when it attempts a return, then it gets 403. When it lists loans, then it sees only its own, with no other person's identity.
- [ ] Given the NFR-001 test conditions and timed desk tests, when tools are checked in, then the client-measured 95th percentile save is under 3 s. The median check-in, including condition recording, is under 30 s and no more than 15 s longer than the current method.

## Technical Notes
- Endpoints: `GET /api/v1/loans` (role-filtered and paginated) and `POST /api/v1/loans/{id}/return` with the `CheckIn` schema (`version`, `condition`, optional `block` with optional `report`, `task_duration_ms`) and `Idempotency-Key`.
- Lock `Member`, then `Tool`. `AllocationEngine` sets `Allocation.live = false` and uses the US-022 flagging operation for `block` issues. Releases pass the `guard_allocation` trigger.
- `SafetyControl` applies the block through a service interface that E05 stories reuse. `ToolBlock` comes from US-017. This story adds `SafetyReport` and `WarningTarget`, and the `ToolBlock.safety_report_id` foreign key.
- `WarningTarget` is a snapshot, so a later cancellation does not remove a person. Being listed does not count as being warned.
- The block commits locally with a `Job` that ships a `RecoveryLedgerEntry` (identifiers only) through the US-004 ledger. A ledger failure never delays or undoes the block.
- `SafetyReport.responsible_person` uses the `LendingPoint` safety contacts. `AuditEvent` detail holds no free text.

## Tasks
- [ ] Add `GET /loans` in `Lending` and `ApiService` with role filtering, ownership checks, pagination and separate member and staff response models.
- [ ] Add the `SafetyReport` and `WarningTarget` migrations in `PrimaryDatabase`, with the `ToolBlock.safety_report_id` foreign key and the restriction on deleting safety reports.
- [ ] Set up `SafetyControl` with an in-transaction block operation: `ToolBlock`, optional `SafetyReport`, `WarningTarget` snapshot, `AuditEvent` and the ledger `Job` in `JobRunner` for `RecoveryLedger`.
- [ ] Implement the `Lending` return operation and `AllocationEngine` release, including `ConditionRecord`, locks, versioning and `ReservationIssue` flags.
- [ ] Add `POST /loans/{id}/return` in `ApiService` with the staff-only policy, `IdempotencyRecord` handling and error codes.
- [ ] Build the check-in screen in `WebClient`: tool selection, condition, safety block step, the three result states, paper fallback instructions and `Localisation` keys.
- [ ] Add PostgreSQL tests for `Lending`, `AllocationEngine` and `SafetyControl`: atomic rollback, block racing reservation, late and early returns, overdue chains, same-day reissue, retries and ledger failure.
- [ ] Measure `POST /loans/{id}/return` save time under load, and run timed desk tests of the `WebClient` flow.

## Open Questions
- This is XL. Proposed split: (1) loan listing, return operation and basic check-in screen; (2) the safety block at check-in, with `SafetyControl`, its tables and ledger job. Add the new story IDs to the PRD story map before splitting. Do not release check-in for real loans without part 2.
- Assumption: as the earliest story that needs them, this one creates `SafetyControl`, `SafetyReport` and `WarningTarget`. US-017 expected an E05 story to create `SafetyReport` and its foreign key. E05 stories that use these, including US-031, US-032 and US-033, must depend on this story and not recreate them. `WarningRecord` and the block endpoints are left to E05.
- Whether the returning borrower belongs in the warning list is not settled. Assumption: targets are people with affected active reservations, since the tool is back. The returning borrower is already linked to the loan.
- When a safety report is required with a block, rather than optional, is not settled. Assumption: it stays optional, as in the design. When one is given, the volunteer enters the actual received time.
- Assumption: a block at check-in is optional and chosen by the volunteer. A noted issue never creates a block automatically.
- A tool returned by someone else, or a partial or damaged return, is recorded in the condition note without assigning fault. Assumption: a partial return closes the loan only if the volunteer records the tool as returned; handling of missing parts is not settled.
- No E04 story covers `POST /loans/{id}/loss`, although the PRD and design describe lost-tool closure and US-009 relies on it. It needs an owning story and ID in the PRD story map. Until then, a lost tool's loan stays open.
- Assumption: a live late-return item disappears when the tool is returned. Closing already saved issues follows the unsettled rule noted in US-022.
- Assumption: this story only accepts `task_duration_ms`. US-063 decides how timings are stored. A current-method baseline is needed.
- Wrong returns are corrected through US-041.
