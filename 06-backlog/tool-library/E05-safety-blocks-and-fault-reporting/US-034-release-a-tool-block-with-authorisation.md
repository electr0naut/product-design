---
id: US-034
title: Release a tool block with authorisation
epic: E05
traces_to: [BR-012, NFR-002]
depends_on: [US-001, US-003, US-032]
components: [WebClient, ApiService, IdentityAccess, SafetyControl, AllocationEngine, JobRunner, RecoveryLedger, EG-Safety, EG-Accounts, POST /blocks/{id}/release, PATCH /accounts/{id}, GET /tools/{id}/blocks, Account, ToolBlock, ReservationIssue, SafetyReport, AuditEvent, IdempotencyRecord, Job, RecoveryLedgerEntry]
priority: Must
estimate: M
status: Draft
---

# US-034: Release a tool block with authorisation

**As a** coordinator, **I want** only authorised people to release a blocked tool with a recorded reason, **so that** every return to lending is accountable.

## Acceptance Criteria
- [ ] Given a coordinator, or a volunteer with `release_block`, who has passed multi-factor authentication, when they release an open block with a reason, then the releaser, time and reason are recorded and audited, and any linked safety report is kept.
- [ ] Given a volunteer without `release_block`, a member, vendor support, or an authorised account without a verified second factor, when they call the release endpoint, then the server refuses it and the block stays open.
- [ ] Given a coordinator removes a volunteer's `release_block` permission, when that volunteer next tries to release, then it is refused, even if they were already signed in.
- [ ] Given a tool has several open blocks, when one is released, then only that block closes and the tool stays unlendable until none are open. No screen describes a released tool as safe, inspected or certified.
- [ ] Given the reason is missing or outside 3–1,000 characters, or the block is already released, when release is submitted, then it is rejected and no existing release details change.
- [ ] Given a release fails or its response is lost, when the user checks or retries with the same idempotency key, then it is recorded at most once, and the app tells them to keep the tool withheld until the result and remaining blocks are confirmed.

## Technical Notes
- `POST /api/v1/blocks/{id}/release` takes `reason`. It allows a coordinator, or a volunteer with `release_block`, with CSRF and an `Idempotency-Key`. The server loads role and permissions on every request.
- `PATCH /api/v1/accounts/{id}` (coordinator, with `version`) grants or removes `release_block`. Accounts holding it must use MFA.
- `ToolBlock` stores `released_by`, `released_at` and `release_reason`, and the database requires a releaser and reason. Blocks cannot be deleted or cleared through a correction.
- The release, `AuditEvent`, ledger `Job` (`block_release`) and idempotency record commit together under the tool lock. After a restore, a release is reapplied only when a person confirms it; otherwise the tool stays blocked (US-053).
- A flagged reservation authorises check-out only once its blocking condition is gone, and every other check still applies.

## Tasks
- [ ] Add `release_block` grant and removal to `PATCH /accounts/{id}` in `IdentityAccess`, with the MFA requirement, audit and immediate-effect tests.
- [ ] Add the `WebClient` coordinator control for the permission.
- [ ] Implement the release service and endpoint in `SafetyControl` and `ApiService`, with reason validation, locking, audit, idempotency and the full role and MFA matrix.
- [ ] Queue the `block_release` `RecoveryLedgerEntry` with the release through `JobRunner`, with failure tests.
- [ ] Update `ReservationIssue` handling through `AllocationEngine`, with tests that other open blocks and issues still prevent check-out.
- [ ] Build the `WebClient` release screen showing all open blocks, with the reason field, safety wording and save states in Spanish and Catalan.
- [ ] Add concurrency tests for two releases of one block, and a release racing a new block, reservation or collection.

## Open Questions
- Who may release blocks and what inspection is needed first are not settled (pilot site, insurer and counsel, before Gate C). Assumption: the system enforces the permission and reason but no inspection checklist or second approver.
- Assumption: this story delivers the `release_block` grant control because no listed story clearly owns it. If US-001 or another account story already provides it, reuse that.
- It is not settled whether releasing the last block resolves `block` reservation issues automatically or staff resolve them in the US-022 queue. Assumption: they stay visible until staff resolve them, and check-out remains refused while the flag is open.
- It is not settled whether outstanding warnings (US-033) affect release. Assumption: they do not prevent it, but the screen shows how many remain, and they stay recordable afterwards.
- Assumption: the person who applied a block may release it if authorised. No separation of duties is specified.
- Assumption: a mistaken report is handled by the same release, with the mistake given as the reason. There is no separate action, and the report is kept subject to approved erasure and retention rules.
