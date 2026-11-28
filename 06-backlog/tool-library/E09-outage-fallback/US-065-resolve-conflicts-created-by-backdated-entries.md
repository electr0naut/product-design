---
id: US-065
title: Resolve conflicts created by backdated entries
epic: E09
traces_to: [BR-014, BR-006, NFR-005]
depends_on: [US-001, US-019, US-020, US-023, US-029, US-030, US-034, US-063, US-064, US-066]
components: [Fallback Module, Fallback API, /api/conflicts, ConflictRecord, Availability Engine, Allocation, Loan, Reservation, ReservationFlag, Tool, Audit Module, AuditEvent, Localisation Module, Web Client]
creates: [/api/conflicts]
priority: Must
estimate: L
status: Draft
---

# US-065: Resolve conflicts created by backdated entries

**As a** volunteer, **I want** to resolve conflicts created by backdated entries, **so that** availability becomes trustworthy again.

## Acceptance Criteria
- [ ] Given open conflicts from backdated entries, when a volunteer opens the conflict list, then each shows its tool, kind, affected records and opening time. Urgent safety conflicts are clearly marked with text, not only colour.
- [ ] Given an open conflict whose cause has been addressed, when a volunteer submits an allowed outcome and a reason, then the resolution, volunteer and time are saved and logged. Any allocation changes happen through the Availability Engine in the same transaction, and the original event records are kept.
- [ ] Given a tool whose last open conflict is resolved, when availability is next checked, then the conflict no longer refuses allocation. Any block, overdue loan, open loan, overlapping allocation or incomplete safety text still applies under the normal rules.
- [ ] Given a tool with another unresolved conflict, when one conflict is resolved, then new reservations and check-outs for that tool are still refused.
- [ ] Given a resolution that would create overlapping active allocations, when it is submitted, then it is refused with `409 allocation_conflict`. No change is saved and the conflict stays open.
- [ ] Given a conflict that someone else has changed or resolved since it was loaded, when a volunteer submits a resolution with the old version, then they get `409 stale_version`, nothing is overwritten and the Web Client shows the current state.

## Technical Notes
- `GET` and `PATCH /api/conflicts` (Fallback API, volunteer role). PATCH uses the `Resolution` schema (`id`, `outcome`, `reason`, `version`) and requires CSRF.
- ConflictRecord (created by US-064) uses `resolved_at`, `resolved_by`, `resolution`, `urgent_safety` and `version`.
- Only the Availability Engine changes Allocation. It locks the Tool row before reading state, and locks several tools in ID order. The `ex_allocation_overlap` constraint is the final overlap check.
- Resolving a conflict never releases a safety block. Release stays with the Safety Module's authorised release flow.
- Affected reservations are not cancelled automatically. Reservation flags stay open until a volunteer resolves them (US-023).
- Lists use cursor pagination, 50 items by default and 100 at most. Responses with personal data use `Cache-Control: no-store`.
- Log each resolution through the Audit Module. AuditEvent `details` holds allow-listed keys only.

## Tasks
- [ ] Add `GET /api/conflicts` to the Fallback API and Fallback Module, with role checks, pagination, privacy-state filtering of related Loan and Reservation data, and urgent safety marking.
- [ ] Add resolution checks and allowed Allocation state changes to the Availability Engine, with Tool locking and rechecks for overlaps and open loans.
- [ ] Add `PATCH /api/conflicts` with CSRF, version checks, ConflictRecord updates and AuditEvent logging in one transaction.
- [ ] Add the Web Client conflict list and resolution screen, with the affected records, links to ReservationFlag handling, Spanish and Catalan text and stale or refused states.
- [ ] Add integration tests for several conflicts on one tool, concurrent resolution and allocation, constraint refusal, rollback, safety blocks remaining in place, the role matrix and audit entries.

## Open Questions
- **Needs a decision before the build:** the PRD and design do not define allowed `outcome` values by conflict kind, what each does to Allocation, Loan or Reservation, or what counts as "addressed". Assumption: a reason alone cannot clear a conflict while the records still show an impossible current state, such as two open loans of one tool. A `conflicted` allocation may become `active` or `released` only if the recorded facts support it and the constraints pass.
- A historical overlap may reflect wrong paper times or what was recorded on two separate sheets. It is not settled how the original records are kept when the loan's `conflicted` flag changes, or whether a resolved historical overlap can remain as recorded.
- Correcting a wrong or duplicate backdated entry may require US-044 (`/api/records/{id}/corrections`), which needs the `view_records` permission. This story does not edit event values. Decide whether US-044 is a prerequisite and what a volunteer without that permission does. If it is a prerequisite, add it to `depends_on`, provided US-044 does not depend on this story.
- Assumption: any volunteer or administrator can resolve any conflict, including urgent safety ones, because the design gives `/api/conflicts` to the volunteer role. The owner should confirm whether urgent safety conflicts need the `release_blocked_tool` permission or a named safety follow-up before closure. The record of that follow-up is not defined.
- This list is for conflicts created by backdated entries. If US-044 corrections also open ConflictRecords, decide whether they are resolved here. Outage-created conflicts must stay distinguishable for pilot reporting.
- If estimating after the outcomes are agreed shows more than 3 days of work, split this into (a) the conflict list with urgent marking and (b) resolution outcomes and allocation changes, using a PRD story map revision for new IDs.
- Assumption: US-023 provides the ReservationFlag resolution flow used here. An earlier story may create ReservationFlag itself, such as one for retiring tools or safety blocks. Check this and the other inferred creators against the other epics' `creates` lists and add the actual creator to `depends_on`.
