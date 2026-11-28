---
id: US-033
title: Track warnings for a blocked tool
epic: E05
traces_to: [BR-012, BR-008]
depends_on: [US-002, US-003, US-005, US-007, US-008, US-017, US-019, US-022, US-025, US-032]
components: [SafetyControl, MemberPrivacy, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, "GET /blocks/{id}/warnings", "POST /blocks/{id}/warnings", "GET /tools/{id}/blocks", "GET /operations/{key}", Member, Tool, Reservation, Loan, ToolBlock, WarningTarget, WarningRecord, IdempotencyRecord, AuditEvent]
creates: ["GET /blocks/{id}/warnings", "POST /blocks/{id}/warnings", WarningRecord]
priority: Must
estimate: M
status: Draft
---

# US-033: Track warnings for a blocked tool

**As a** volunteer, **I want** to see who needs a warning about a blocked tool and record the outcome, **so that** no affected person is missed.

## Acceptance Criteria
- [ ] Given a block on a tool with a current borrower or affected reservations, when a volunteer or coordinator opens its warning list, then each target shows the person, the related loan or reservation, their recorded contact channel and warning status. A person with no email or sign-in is still listed.
- [ ] Given a target, when staff record the method, outcome (`warned`, `attempted` or `unreachable`) and actual time, then the record, recorder and an audit event are saved together, and earlier attempts are kept.
- [ ] Given targets with no record, or only `attempted` or `unreachable` records, when the list is viewed, then they remain shown as not warned. Being listed or sent an automatic message never counts, and only a `warned` record completes a target.
- [ ] Given a listed reservation that is later cancelled, a loan that is returned or a block that is released, when the list is reopened, then the target and its records are still there with their status.
- [ ] Given a target from another block, a missing or invalid field, a member session or a repeated request, when a warning is sent, then the other-block target and invalid data are refused, the member gets 403 and a true repeat creates one record. A failed save keeps the entered data and shows that it was not saved.

## Technical Notes
- Endpoints: `GET` and `POST /api/v1/blocks/{id}/warnings`. `POST` uses `WarningCreate` (`target_id`, `method`, `outcome`, `occurred_at`), CSRF protection and `Idempotency-Key`.
- `WarningTarget` is the snapshot written by the block operation (US-025, extended in US-032). This story adds `WarningRecord`.
- `SafetyControl` reads contact details through `MemberPrivacy`. Show no more member data than the warning task needs, with `Cache-Control: no-store`.
- Warnings are manual. This story sends no messages.
- A warning does not resolve the reservation issue. That remains in the US-022 queue.
- `AuditEvent` detail holds no names, contact details or free text.

## Tasks
- [ ] Add the `WarningRecord` migration in `PrimaryDatabase`, with outcome checks and indexes.
- [ ] Add `GET /blocks/{id}/warnings` in `SafetyControl` and `ApiService` with derived status, minimal contact data and pagination.
- [ ] Add `POST /blocks/{id}/warnings` with target validation, the staff-only `IdentityAccess` policy, `IdempotencyRecord` handling and `AuditEvent`.
- [ ] Build the warning list and outcome entry in `WebClient`, opened from the tool's blocks and after a block is saved, with `Localisation` keys and no reliance on colour alone.
- [ ] Add `SafetyControl` tests for snapshot persistence, outcome status, retries, role access and assisted members.

## Open Questions
- The design has no list of outstanding warnings across all blocks. Assumption: staff reach each list from its tool's blocks. This could let a target be missed, so the tech lead should decide whether a cross-tool view is needed. It would need a design change.
- Who must give warnings, how quickly, and what to do when someone is unreachable are not settled. The pilot site must decide before Gate C.
- When a safety block is applied at check-in, whether the returning borrower needs a warning is unsettled (see US-025). Assumption: they are not a target.
- Whether earlier borrowers need warnings is not covered. Assumption: only current borrowers and people with active reservations at the time of the block are targets.
- Several blocks on one tool can list the same person more than once. Assumption: each block is tracked separately.
- Loans entered later from paper may add people who need a warning. Assumption: the E08 backdated-entry work adds those targets.
- The values for `method` are not defined. Assumption: it is short text. `WarningCreate` has no note field.
- Assumption: warning records can still be added after a block is released.
