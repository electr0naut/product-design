---
id: US-032
title: Block a tool from reservation and check-out
epic: E05
traces_to: [BR-012, NFR-006]
depends_on: [US-008, US-019]
components: [WebClient, ApiService, SafetyControl, AllocationEngine, PrimaryDatabase, JobRunner, RecoveryLedger, EG-Safety, POST /tools/{id}/blocks, GET /tools/{id}/blocks, ToolBlock, Tool, Allocation, ReservationIssue, AuditEvent, IdempotencyRecord, Job, RecoveryLedgerEntry]
priority: Must
estimate: L
status: Draft
---

# US-032: Block a tool from reservation and check-out

**As a** volunteer, **I want** to mark a tool broken, under repair or reported unsafe, **so that** it cannot be reserved or checked out.

## Acceptance Criteria
- [ ] Given an active tool, when a volunteer or coordinator applies a `broken`, `under_repair` or `reported_unsafe` block, then it takes effect on saving, staff see it prominently in text with its reason, and it stays open until released. It never expires automatically.
- [ ] Given a tool has an open block, when anyone tries to create or widen a reservation or loan claim, or collect a reservation, including by direct allocation write, then it is refused (409 `tool_blocked` through the API) and no allocation changes.
- [ ] Given the tool has active reservations, when it is blocked, then those reservations are kept and flagged with a `block` issue. Cancelling or narrowing them, and returning an open loan, remain possible.
- [ ] Given a block and a reservation or collection claim are submitted at the same time, when both transactions finish, then either the claim is refused, or it committed first and is covered by the block (a reservation is flagged, and collection leaves an open loan to follow up). No claim is accepted after the block commits.
- [ ] Given the tool already has an open block, when another is applied, then each is stored separately and the tool remains blocked while any is open.
- [ ] Given the block cannot be saved or its result is unknown, when the volunteer sees the screen, then it never shows "Saved". It says to withhold and physically mark the tool, add it to the fallback list and record it on paper, and a retry with the same key creates no duplicate.

## Technical Notes
- `POST` and `GET /api/v1/tools/{id}/blocks` (`EG-Safety`; volunteer or coordinator; CSRF; `Idempotency-Key` on POST).
- `ToolBlock`: `reason`, `applied_by`, `applied_at`, `effective_at` and the release fields. "Blocked" is derived from any open block and is never an editable field. The app role cannot delete `ToolBlock` rows.
- `SafetyControl` saves the block. Only `AllocationEngine` writes `ReservationIssue` and `Allocation`. Lock the `Tool` row with `FOR NO KEY UPDATE`; where a `Member` row is also locked, lock it first. No external call is made while the lock is held.
- The `guard_allocation` trigger refuses claims that gain on a blocked tool and lets releases and narrowing pass. A block changes no allocation row.
- The block, reservation flags, `AuditEvent`, ledger `Job` and idempotency record commit together. The ledger job runs immediately, and an external failure never delays or undoes the block. Alert if an entry is unshipped after 5 minutes.
- Member-facing tool and availability responses must show the tool as blocked or unavailable without any other person's identity. Allocations are never cached.

## Tasks
- [ ] Add the `ToolBlock` migration with its constraints, partial index and revoked app-role delete in `PrimaryDatabase`.
- [ ] Add or verify the open-block check in `guard_allocation` and `AllocationEngine`, with direct-write tests on real PostgreSQL for refused gains and allowed releases.
- [ ] Implement the `SafetyControl` block service and `POST` and `GET /tools/{id}/blocks`, with `AuditEvent`, idempotency, error codes and the role matrix.
- [ ] Add `AllocationEngine` flagging of affected `ReservationIssue` records in the block transaction.
- [ ] Add the `RecoveryLedgerEntry` job for blocks through `JobRunner`, with retry, the unshipped alert signal and failure tests.
- [ ] Build the `WebClient` apply-block screen and blocked-tool display, with the saved, not-saved and unknown states in Spanish and Catalan. Status must not rely on colour alone.
- [ ] Add concurrency tests for a block racing a reservation and a collection claim, several blocks, and cancellation or return while blocked.

## Open Questions
- Assumption: US-019 delivers `AllocationEngine`, `Reservation`, `ReservationIssue`, `Allocation` and the guard. The guard refers to `ToolBlock`, so the E03 and E05 migrations need an agreed order, without making US-019 depend on this story.
- Check-out screens come later. Assumption: this story proves refusal through the engine and database, and US-023 and US-024 add end-to-end check-out and block race tests. US-025 owns the single-transaction check-in with a block. All must pass before Gate C.
- Assumption: shared `AuditEvent`, idempotency, `Job` and ledger storage foundations exist or are built where first needed. The story map does not clearly assign them. If the job runner or ledger storage must be built here, re-estimate as XL and split the ledger task into a separate piece of work.
- Assumption: `reported_unsafe` can be applied without a linked report only when a volunteer marks the tool on their own observation. A report received from someone else follows US-031. The design makes `report` optional but does not say when it is required.
- Assumption: without a report, `effective_at` equals the entry time. The block input has no free-text note or actual-time field.
- Assumption: retired tools can still be blocked, so that a safety concern can be recorded. The documents do not say.
- Blocks received during an outage must be added to the fallback list by hand. The list belongs to US-048 and backdated blocks to US-049.
- The technical design, dated 2026-11-28, recorded that it found no PRD approval in `review/tool-library.json`. This was not rechecked for this story. The owner should confirm the review status before build, which also requires Gate A.
