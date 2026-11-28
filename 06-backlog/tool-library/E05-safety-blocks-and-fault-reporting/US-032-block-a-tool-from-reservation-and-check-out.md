---
id: US-032
title: Block a tool from reservation and check-out
epic: E05
traces_to: [BR-012, NFR-006]
depends_on: [US-002, US-003, US-004, US-007, US-008, US-012, US-017, US-018, US-019, US-022, US-023, US-024, US-025]
components: [SafetyControl, AllocationEngine, Catalogue, ApiService, IdentityAccess, JobRunner, RecoveryLedger, WebClient, Localisation, PrimaryDatabase, "POST /tools/{id}/blocks", "GET /tools/{id}/blocks", POST /reservations, POST /loans, GET /tools, "GET /tools/{id}", "GET /tools/{id}/availability", "GET /operations/{key}", Tool, Reservation, ReservationIssue, Allocation, Loan, ToolBlock, SafetyReport, WarningTarget, IdempotencyRecord, Job, AuditEvent]
creates: ["POST /tools/{id}/blocks", "GET /tools/{id}/blocks"]
priority: Must
estimate: L
status: Draft
---

# US-032: Block a tool from reservation and check-out

**As a** volunteer, **I want** to mark a tool broken, under repair or reported unsafe, **so that** it cannot be reserved or checked out.

## Acceptance Criteria
- [ ] Given a volunteer or coordinator, when they block a tool as `broken`, `under_repair` or `reported_unsafe`, then the block, reservation flags, warning targets, audit event and ledger job are saved together. The block is shown prominently without relying on colour alone.
- [ ] Given a tool with any open block, when anyone tries to reserve it, check out a reservation or walk-in, or expand a claim on it, then the server refuses with `tool_blocked` and no date shows as available. A block never expires automatically.
- [ ] Given a block sent at the same time as a reservation or check-out, when both are processed, then they run one after the other under the tool lock. If the block saves first, the other is refused. Otherwise, a saved reservation is flagged and listed for warning, and a saved loan's borrower is listed for warning.
- [ ] Given a tool on loan, with reservations or already blocked, when it is blocked, then the current borrower and people with affected active reservations are listed as warning targets. No reservation is cancelled, a second block is kept separately, and returns and cancellations still succeed.
- [ ] Given a block that cannot be saved, or whose result cannot be checked, when the volunteer sees the outcome, then it clearly shows "Not saved" or "Result unknown". It tells them to mark and withhold the physical tool, add it to the fallback list and record the report on paper.
- [ ] Given a member session, an invalid reason or a repeated request, when a block is sent, then a member gets 403, an invalid reason gets 400 and a true repeat creates one block. If ledger storage is unavailable, the block still applies at once and shipping is retried.

## Technical Notes
- Endpoints: `GET` and `POST /api/v1/tools/{id}/blocks`. `POST` uses `BlockCreate`, CSRF protection and `Idempotency-Key`. This story covers blocks without a report. US-031 adds `report`.
- Reuse the `SafetyControl` in-transaction block operation from US-025, used at check-in. Do not build a second one. Extend it to include the current borrower of a tool on loan in `WarningTarget`.
- Lock the `Tool` row with `FOR NO KEY UPDATE` before reading loans and reservations, so the target snapshot cannot miss a concurrent claim.
- Blocking changes no `Allocation` rows. The `guard_allocation` trigger from US-019 refuses new or expanded claims and collection.
- Flag reservations with `block` issues through the `AllocationEngine` operation from US-022.
- `ToolBlock` comes from US-017. The derived `blocked` value and availability behaviour also come from US-017. "Blocked" is never stored as an editable field.
- The `RecoveryLedgerEntry` holds identifiers only. No external call is made under the tool lock.

## Tasks
- [ ] Extend the `SafetyControl` block operation for standalone blocks, including current-borrower `WarningTarget` rows and `AllocationEngine` flags.
- [ ] Add `POST /tools/{id}/blocks` in `ApiService` with the staff-only `IdentityAccess` policy, `IdempotencyRecord` handling and error codes.
- [ ] Add `GET /tools/{id}/blocks` in `ApiService` with a paginated staff-only response showing open and released blocks.
- [ ] Build the block action, block list and prominent status in `WebClient`, with search or typed-code selection and `Localisation` keys.
- [ ] Add the saved, not-saved and unknown-result screens in `WebClient`, with paper fallback instructions.
- [ ] Add `AllocationEngine` and `SafetyControl` PostgreSQL tests for blocks racing `POST /reservations` and `POST /loans`, several blocks, retired tools, direct `Allocation` writes and `ToolBlock` delete attempts.
- [ ] Test the `RecoveryLedger` job for `ToolBlock` entries, including storage failure, retry and identifier-only content, and measure save time under the proposed load.

## Open Questions
- US-025 already creates `SafetyControl`, `SafetyReport` and `WarningTarget`, and US-017 creates `ToolBlock` and `ReservationIssue`. This story therefore follows check-in. The US-009 note saying this story creates `ReservationIssue` needs updating.
- US-023 and US-024 tests rely on block fixtures. Real loans must not start until this story is done (Gate C).
- Assumption: a `reported_unsafe` block can be saved here without a report, because `report` is optional. Whether it must have a report, and so always go through US-031, is not settled.
- `BlockInput` has no note field. Assumption: a block without a report records only its reason.
- Assumption: any volunteer or coordinator can apply any block reason, including to a retired tool.
- The design asks for a paper or fallback-list note for new blocks in case the host is lost before the ledger entry ships. The runbook owner is not named. The unshipped-entry alert is left to US-054.
- Assumption: a safety block does not wait for the pilot timing targets. NFR-001 sets save limits only for reservation, check-out and check-in.
