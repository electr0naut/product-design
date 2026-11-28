---
id: US-041
title: Resolve disputes with auditable corrections
epic: E07
traces_to: [BR-019, BR-023]
depends_on: [US-027, US-040, US-042]
components: [WebClient, ApiService, RecordsDataControl, Lending, AllocationEngine, PrimaryDatabase, "GET /disputes", "POST /disputes/{id}/resolution", "POST /corrections", Dispute, Correction, AuditEvent, Loan, ConditionRecord, Acknowledgement, Allocation, ReservationIssue, IdempotencyRecord]
priority: Must
estimate: L
status: Draft
---

# US-041: Resolve disputes with auditable corrections

**As a** coordinator, **I want** to resolve disputes with auditable corrections, **so that** records can be fixed without hiding what changed.

## Acceptance Criteria
- [ ] Given an open dispute, when the coordinator upholds the record with a reason, then the record is unchanged, and the decision, reason, coordinator and time are saved with an audit event and shown as the dispute's outcome.
- [ ] Given an open dispute, or an error found without a dispute, when the coordinator corrects an allow-listed field with a reason and the current record version, then the owning service applies the change and saves the `Correction` (old value, new value, actor, time, reason) and audit event in the same transaction. A dispute resolution also updates the dispute in that transaction.
- [ ] Given a correction to a field that is not on the allow-list, an attempt to clear a safety block, a missing reason or a user who is not a coordinator, when it is submitted, then it is refused and nothing changes.
- [ ] Given a stale record version or an already resolved dispute, when a correction or resolution is submitted, then the API returns 409 and no second change is made.
- [ ] Given a date correction that would conflict with another allocation or fail the allocation guard, when it is submitted, then `AllocationEngine` refuses it with a specific reason, and the record, dispute and allocation stay unchanged.
- [ ] Given a retried correction with the same idempotency key and payload, when it is received, then the original result is returned. The same key with a different payload returns 409.

## Technical Notes
- `POST /disputes/{id}/resolution` uses `DisputeResolve` (`corrected` or `upheld`). `POST /corrections` uses `CorrectionCreate`, with a server allow-list per record type.
- Corrections go through `Lending` as owner of the record. Any date change goes through `AllocationEngine`, the only writer of `Allocation` and `ReservationIssue`, using the `Member` then `Tool` lock order.
- If a lost tool is found, the coordinator records an audited correction. The tool's block stays until it is released through `SafetyControl`.
- Ordinary users cannot edit or delete a `Correction`. Its values and reason remain subject to approved erasure and retention rules (US-045).
- `AuditEvent.detail` holds the field name and references, not old or new free-text values.
- US-027 is a dependency only if signed-document or equivalent-note fields are correctable. See Open Questions.

## Tasks
- [ ] Add the `Correction` model and migration, and define the field allow-list and validation for each record type in `RecordsDataControl`.
- [ ] Implement `POST /corrections` for non-date fields through `Lending`, with version checks, idempotency and audit.
- [ ] Route date corrections through `AllocationEngine`, updating the allocation and reservation issues atomically.
- [ ] Implement `POST /disputes/{id}/resolution` for upheld and corrected outcomes, reusing the correction service in one transaction.
- [ ] Build the coordinator dispute queue, resolution and direct correction screens in `WebClient`, showing the earlier and new values.
- [ ] Add tests for roles, disallowed fields, block clearing, stale versions, date conflicts, rollback and retries.

## Open Questions
- Assumption: the allow-list covers loan times and due date, condition result and note, and acknowledgement method. The exact fields, including loss outcome and borrower, are not settled. US-027 is listed as a dependency on the assumption that its fields are included. Remove it if they are not, especially if that Should story is cut.
- Assumption: correcting a wrongly selected tool is **not** included in this estimate. The PRD sends it to US-041, but the design makes `Allocation.tool_id` immutable, keeps `Allocation.loan_id` unique and revokes allocation deletes, so the loan's claim cannot simply be moved or replaced. This needs a design decision, plus a rule for the related acknowledgement and condition records. If it must be in the pilot, treat the story as XL and split it into (a) disputes and field or date corrections and (b) wrong-tool correction.
- Assumption: a found lost tool stays retired unless the design is extended. Recording a loss retires the tool, and the API has no way to make it active again.
- Assumption: `DisputeResolve` has no dispute version or idempotency key, so only an open dispute can be resolved, enforced under a row lock. A resolved dispute cannot be reopened.
- Assumption: the member sees the outcome and reason in the app. Any other notification is manual.
