---
id: US-034
title: Release a blocked tool with authorisation and a reason
epic: E05
traces_to: [BR-012]
depends_on: [US-002, US-003, US-004, US-007, US-008, US-017, US-018, US-019, US-022, US-023, US-025, US-032]
components: [SafetyControl, AllocationEngine, ApiService, IdentityAccess, JobRunner, RecoveryLedger, WebClient, Localisation, PrimaryDatabase, "POST /blocks/{id}/release", "GET /tools/{id}/blocks", "PATCH /accounts/{id}", "GET /operations/{key}", "GET /tools/{id}/availability", GET /reservation-issues, POST /loans, Account, Tool, Reservation, ReservationIssue, Allocation, Loan, ToolBlock, SafetyReport, IdempotencyRecord, Job, AuditEvent]
creates: ["POST /blocks/{id}/release"]
priority: Must
estimate: M
status: Draft
---

# US-034: Release a blocked tool with authorisation and a reason

**As a** coordinator, **I want** only authorised people to release a blocked tool with a recorded reason, **so that** every return to lending is accountable.

## Acceptance Criteria
- [ ] Given an open block, when a coordinator, or a volunteer with `release_block`, releases it with a reason after a verified second factor, then the releaser, time, reason, audit event and ledger job are saved together. The block and any safety report are kept.
- [ ] Given a member, a volunteer without `release_block`, vendor support or a session without a verified second factor, when release is attempted, then it is refused and the block stays open. A permission removed by a coordinator stops applying from the person's next request.
- [ ] Given a missing reason, one under 3 or over 1000 characters, or an already released block, when release is sent, then it gets 400 or 409 as appropriate and nothing changes. A true repeat with the same idempotency key returns the original result.
- [ ] Given a tool with several open blocks, when one is released, then only that block closes. The tool stays blocked, and refused for reservation and check-out, until none is open.
- [ ] Given release of the last open block, when availability is read, then the block no longer makes the tool unavailable. Open or overdue loans, retirement, allocations and exceptions still apply, and no screen says the tool is safe, inspected or certified.
- [ ] Given affected reservations, when the last block is released, then none is changed or cancelled automatically, and none authorises check-out while any other blocking condition remains. A release racing a new block never closes or hides the new one.

## Technical Notes
- Endpoint: `POST /api/v1/blocks/{id}/release` with the `Reason` schema, CSRF protection and `Idempotency-Key`.
- `SafetyControl` locks the `Tool` row, rechecks that the block is open, then sets `released_by`, `released_at` and `release_reason`. The `ToolBlock` checks require all of these together.
- `IdentityAccess` loads role and permissions on every request. `release_block` is granted through `PATCH /accounts/{id}` (US-004), and requires a second factor (US-003).
- `AllocationEngine` remains the only writer of `ReservationIssue`. Check-out rechecks open blocks and reservation issues.
- The `block_release` ledger entry holds identifiers only. After a restore, a person must confirm a release before it is applied (US-053). Otherwise the tool stays blocked.
- Blocks cannot be cleared through corrections, paper entry or retirement. There is no automatic expiry.

## Tasks
- [ ] Add the release operation to `SafetyControl` with tool locking, one-block release, `AuditEvent` and the `RecoveryLedger` job in `JobRunner`.
- [ ] Add `POST /blocks/{id}/release` in `ApiService` with the `IdentityAccess` permission and second-factor policy, validation and `IdempotencyRecord` handling.
- [ ] Update `AllocationEngine` handling of `block` entries in `ReservationIssue` after release, keeping them flagged while any block remains.
- [ ] Build the release action and history in `WebClient`, showing remaining blocks, release wording that makes no safety claim, result states and `Localisation` keys.
- [ ] Add `SafetyControl` tests for the role matrix, permission removal, several blocks, concurrent release and block, retries and `RecoveryLedger` failure.
- [ ] Test `GET /tools/{id}/availability`, `GET /reservation-issues` and `POST /loans` behaviour after partial and final release.

## Open Questions
- Who can release blocks, and what inspection is needed first, must be decided by the pilot site, insurer and counsel. Assumption: the system requires only authorisation and a reason, with no inspection field.
- How a saved `block` reservation issue closes after the last block is released is unsettled (see US-022). Assumption: it stays in the queue until staff choose keep, which can close it only when no block remains. Because only one open issue per reservation and kind is allowed, one issue covers several blocks.
- Assumption: the person who applied a block, or recorded its report, can release it if authorised. No second-person approval is required.
- Assumption: release is allowed while warnings are outstanding. The screen shows that they are outstanding, and the targets and records remain. The pilot site should confirm whether this is acceptable.
- Release requires a connection. How a release decision made during an outage is handled is not defined. Assumption: the tool stays blocked until release is recorded in the system.
- The release reason is free text. Assumption: guidance discourages health details and unnecessary personal data.
