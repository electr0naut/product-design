---
id: US-030
title: Check out a tool to a walk-in borrower
epic: E04
traces_to: [BR-006, BR-007, BR-009, NFR-013]
depends_on: [US-001, US-005, US-007, US-016, US-019, US-026, US-028, US-066]
components: [Web Client, Lending Module, Availability Engine, Loan Text Module, Member Module, Audit Module, Localisation Module, /api/loans, /api/members, /api/acknowledgements, Loan, ConditionRecord, Allocation, Acknowledgement, Member, Tool, LendingRules]
creates: [Lending Module, /api/loans, Loan, ConditionRecord]
priority: Must
estimate: L
status: Draft
---

# US-030: Check out a tool to a walk-in borrower

**As a** volunteer, **I want** to check out a tool to an eligible walk-in borrower, **so that** unreserved loans share the same availability record.

## Acceptance Criteria
- [ ] Given a lendable tool, an eligible member record and a current unused acknowledgement for both, when the volunteer records the starting condition, chooses a permitted due date and confirms, then the `walk_in` loan, its allocation, condition record and audit event commit together, with named borrower, due date, event and entry times and recording volunteer.
- [ ] Given a requested period that overlaps another active allocation, when the volunteer confirms, then it is refused without revealing more than the role allows. A shorter due date that avoids the overlap is accepted only if the configured rules allow shorter walk-ins.
- [ ] Given a tool that is blocked, retired, lacks complete safety text, has an open conflict, has an overdue loan or has any open loan, when check-out is attempted, then it is refused even if the screen previously showed the tool as available.
- [ ] Given a borrower with no member record, no adult eligibility or an excluding privacy state, or a missing, used, mismatched or outdated acknowledgement, when check-out is attempted, then nothing is recorded and the reason is shown. Outdated text requires a new acknowledgement.
- [ ] Given two simultaneous check-outs or reservation-and-check-out requests for overlapping periods of one tool, when both reach the server, then exactly one succeeds and the other receives a conflict.
- [ ] Given a failed or timed-out save or a repeated confirmation, when the volunteer retries with the same `Idempotency-Key`, then entered data is kept and at most one loan exists. A confirmed failure says nothing was recorded, and a timeout says the save is not confirmed.

## Technical Notes
- **`/api/loans`:** `POST` with `CheckoutCreate` (`tool_id`, `member_id`, `source=walk_in`, `due_date`, `acknowledgement_id`, `condition`, optional `condition_note`). Volunteer or MFA-verified administrator, with CSRF and `Idempotency-Key`. `reservation_id` must be absent.
- **Availability Engine:** locks the `Tool` row `FOR UPDATE` before any member row, uses `READ COMMITTED`, and creates the `Allocation` as a half-open range `[start, due_date + 1)` in the lending point's time zone. Overdue is calculated at decision time.
- **`LendingRules`:** `loan_period_days`, `allow_shorter_walk_in` and `time_zone`.
- **`Loan`:** one open, non-conflicted loan per tool (`uq_loan_open_tool`). A non-backdated loan needs an acknowledgement, and each acknowledgement is used once.
- **`ConditionRecord`:** `stage=out`; the application role cannot update or delete it.
- **Members:** found through `/api/members`; search terms are not logged.
- **Performance:** check-out is also subject to NFR-001 save time, which is verified with the NFR-013 handover timing.

## Tasks
- [ ] Add migrations for `Loan` and `ConditionRecord` with constraints, indexes, role grants and the `Allocation.loan_id` foreign key.
- [ ] Add walk-in allocation to the Availability Engine, with tool locking, all refusal checks, due date rules and conflict error mapping.
- [ ] Create the Lending Module check-out service, validating eligibility, privacy state and the acknowledgement and committing the loan, condition and Audit Module event together.
- [ ] Add `POST /api/loans` for walk-ins, with the `CheckoutCreate` schema, authorisation, CSRF and idempotency.
- [ ] Build the Web Client check-out screen: tool from US-026, member selection, acknowledgement from US-028, explicit condition, due date and confirmation, preserving data after errors.
- [ ] Add Spanish and Catalan strings through the Localisation Module for all steps and refusal codes.
- [ ] Add PostgreSQL tests for concurrency, overlaps, overdue and blocked tools, acknowledgement reuse and retries, then measure save and handover times.

## Open Questions
- Assumption: although US-029 has the lower ID, this story creates the shared check-out pieces so walk-ins can be built before reservations. `Loan.reservation_id` is part of this schema. US-029 adds its foreign key if `Reservation` does not exist yet.
- Assumption: US-019 creates the Availability Engine and `Allocation` without depending on an E04 story. The design's `Allocation` refers to `Reservation` and `Loan`, and its overdue check reads `Loan`. US-019's migration and tests must be aligned: this story adds the loan foreign key and the loan-based checks. If US-019 creates `Loan`, move it out of `creates` here.
- Assumption: US-005 creates the Member Module, `Member` and `/api/members`, and US-016 creates `LendingRules`.
- It is not settled whether a walk-in can take a shorter loan before a reservation. The pilot's rule configures this. It is also unsettled whether a due date shorter than the loan period is allowed without a later reservation, and how same-day return dates work. Assumption: the default offered is the configured loan period, a longer date is refused, and any shorter date needs `allow_shorter_walk_in`.
- It is not settled whether `membership_status=inactive` prevents a loan. Assumption: adult eligibility and privacy state are enforced, and membership status is shown but is not a separate refusal until the pilot rules decide.
- The privacy states that forbid lending depend on the controller's decision. Assumption: `restricted`, `blocked` and `erased` all prevent check-out until decided otherwise.
- It is not settled whether a starting "issue" requires a note or a fault report. Assumption: neither.
- NFR-001 is not in this story's PRD trace. Its save target for check-out is traced through US-029, but both paths should be measured.
