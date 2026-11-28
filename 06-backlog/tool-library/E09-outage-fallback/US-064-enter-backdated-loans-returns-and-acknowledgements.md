---
id: US-064
title: Enter backdated loans, returns and acknowledgements
epic: E09
traces_to: [BR-014, BR-009, NFR-005]
depends_on: [US-001, US-005, US-007, US-019, US-020, US-027, US-028, US-029, US-030, US-031, US-034, US-041, US-063, US-066]
components: [Fallback Module, Fallback API, /api/backdated-entries, Availability Engine, Allocation, Loan, ConditionRecord, Acknowledgement, LoanTextVersion, ToolSafetyVersion, ConflictRecord, Reservation, ReminderDelivery, Tool, Member, IdempotencyKey, Audit Module, AuditEvent, Localisation Module, Web Client]
creates: [/api/backdated-entries, ConflictRecord]
priority: Must
estimate: XL
status: Draft
---

# US-064: Enter backdated loans, returns and acknowledgements

**As a** volunteer, **I want** to enter backdated loans, returns and acknowledgements, **so that** the record reflects what happened during an outage.

## Acceptance Criteria
- [ ] Given a paper record of a check-out or return, when a volunteer enters it with the actual time and paper reference, then the loan is saved as backdated. The event time, entry time and the volunteer who entered it are kept separately and logged. A return closes the loan, records its condition, releases its allocation and cancels pending reminders in one transaction.
- [ ] Given an acknowledgement captured on paper, when it is entered, then it records the person, tool, text and safety versions shown, language, capture method `paper`, who entered it, event time and entry time. It is never worded as a waiver.
- [ ] Given a paper loan with no acknowledgement or condition result, when it is entered, then the acknowledgement stays empty and the missing condition is saved as `not_recorded`. Neither is filled in or inferred, including as `no_issue`.
- [ ] Given a backdated event that overlaps an allocation or actual loan times, including past loans, when it is saved, then the record of what happened is kept. A conflicting allocation is saved as `conflicted`, a ConflictRecord marked as outage-created is opened in the same transaction, and new reservations and check-outs for the tool are refused while it is open.
- [ ] Given a paper loan of a tool recorded as blocked, when it is entered, then the loan is saved with an urgent safety conflict, the block stays in place and the volunteer is told that urgent safety follow-up is needed. The design does not settle how to judge a block that started after the loan (see Open Questions).
- [ ] Given a missing required value, an impossible sequence such as a return before check-out, or a paper loan whose reference is already recorded for that tool, when it is submitted, then nothing from that entry is saved, the reason is explained and the form keeps the entered data. A retry with the same `Idempotency-Key` and content creates no second record.

## Technical Notes
- `POST /api/backdated-entries` (Fallback API, volunteer role) uses `BackdatedCreate`, CSRF and `Idempotency-Key`. A matching retry returns the stored result. A different request with the same key gets `409`.
- Only the Availability Engine creates or changes allocations. It locks the Tool row first, before any Member row. It saves conflicts outside the exclusion constraint and explicitly checks overlaps between actual loan times.
- Loan uses `backdated`, `conflicted`, `paper_ref`, `checked_out_at`, `checkout_entered_at`, `returned_at` and `return_entered_at`. Only a backdated loan may have no acknowledgement. `ck_return_order` and `uq_loan_paper` apply.
- ConditionRecord allows `not_recorded` only for backdated entries.
- Acknowledgement and ConditionRecord cannot be updated or deleted by the application role.
- This story creates ConflictRecord, with its `outage_created`, `urgent_safety` and `version` fields. US-065 resolves these records.
- `BackdatedCreate.acknowledgement` is a generic object. Define and validate its contract before building, and keep the OpenAPI document and Pydantic schemas consistent.

## Tasks
- [ ] Add the ConflictRecord migration, role grants and model. Make the Availability Engine refuse new reservations and check-outs for a tool with an open conflict, if US-019 has not already built this check.
- [ ] Add the backdated check-out path in the Availability Engine and Fallback Module for Loan, Allocation, ConditionRecord and ReminderDelivery. Include overlap detection, blocked-tool urgent conflicts and concurrency tests.
- [ ] Add the backdated return path in the Fallback Module and Availability Engine. Cover sequence checks, condition, allocation release, reminder cancellation and historical overlaps.
- [ ] Define the typed acknowledgement contract and add backdated Acknowledgement entry with LoanTextVersion and ToolSafetyVersion checks, including the missing-acknowledgement case.
- [ ] Add `/api/backdated-entries` to the Fallback API, with role checks, CSRF, IdempotencyKey, duplicate paper reference handling and AuditEvent logging.
- [ ] Add the Web Client entry forms for check-out, return and acknowledgement, with Spanish and Catalan text, preserved input, explicit "not recorded" choices and conflict and urgent safety messages. Show success only after the server confirms the save.
- [ ] Add integration tests for event and entry times, missing data, impossible sequences, duplicate and retried entries, the role matrix, rollback and refusal of new allocations after a conflict.

## Open Questions
- **Size (XL):** split this before it is scheduled. Suggested split: (a) ConflictRecord, `/api/backdated-entries` and backdated check-out with conflict detection; (b) backdated returns; (c) backdated acknowledgements, including linking one to a loan already entered. New IDs must come from a PRD story map revision. Each part also needs its own size check.
- **Contract gap:** `BackdatedCreate` has no `source` or `reservation_id`, but Loan requires a source and links reservation loans to a reservation. Assumption: both are added. The volunteer states what happened, and the source is never guessed. A matched reservation reuses its allocation and is marked `collected`.
- **Duplicate gap:** `uq_loan_paper` covers one `paper_ref` per tool on Loan only. Returns and acknowledgements have no place to store their own reference, and IdempotencyKey does not stop two volunteers entering the same paper record separately. The design also says a duplicate `paper_ref` is refused. Decide whether one reference covers a whole paper loan, including its return and acknowledgement, or whether each event needs a stored unique reference. Assumption until then: a second return for a closed loan and a second acknowledgement for the same loan are refused.
- Two volunteers could enter the same paper record with different references. Assumption: this is saved and flagged as a conflict, not merged automatically.
- Assumption: an acknowledgement records the versions actually shown during the outage, even if newer ones have since been published. The current-version check for live check-out does not apply. It is also unsettled whether one can be added later to a backdated loan that was saved without it, and how it is linked.
- Assumption: event times in the future are impossible and are rejected. The PRD and design do not say whether a return can be entered before its check-out. Assumption: it is refused and the check-out must be entered first. If no paper check-out exists, the manual process needs a decision.
- `due_date` is optional in `BackdatedCreate` but required on Loan, and `condition` is optional. Assumption: a due date is required for a check-out and is never calculated silently. If the paper record has none, the entry cannot be saved until the owner decides how to handle it.
- It is not settled how to record a paper loan to someone with no member record, or to someone not adult-eligible or restricted by privacy state. Loan requires a member. Assumption: eligibility is never changed or invented to save an entry. The owner and controller must decide whether such loans are saved and flagged, and which conflict kind applies.
- The design does not say whether "blocked tool" means blocked at the time of the event or at the time of entry. Assumption: raise the urgent safety conflict if the tool is blocked at entry or was blocked at the event time, so that a person reviews either case.
- ConflictRecord `kind` values and the structure of `record_refs` are not defined.
- Assumption: reminders for a backdated open loan follow US-041's scheduling and catch-up rules. No past due reminder is sent for a loan that is already overdue or returned. Whether a conflicted loan gets reminders is not settled.
- **Safety scope:** `BackdatedCreate` also allows `safety_report`. The design requires newer reports and blocks to be re-entered after a restore. This story's title and PRD scope cover only loans, returns and acknowledgements, so these criteria exclude safety reports. `ReportCreate` has no event time itself, although `BackdatedCreate.occurred_at` could supply it. The owner must assign this to a Must story before the pilot, through a PRD story map change if needed. It is also unsettled whether a paper return with a fault report can be entered as one transaction.
- Assumption: ConflictRecord is created here because this story is the first in E09 to store one. US-019 (open-conflict refusal) or US-044 (corrections that are saved and flagged) may need it earlier. If so, move it to the earliest of those stories, remove it from `creates` here and keep that story in `depends_on`. US-044 would then need adding.
- The creators of the other shared entities, modules and the Availability Engine are inferred from the PRD story map (for example US-019, US-027, US-028, US-031 and US-041). IdempotencyKey, ToolSafetyVersion and Web Client creators also need checking against the other epics' `creates` lists.
