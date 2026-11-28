---
id: US-062
title: Loan volume, record quality, return timing and condition measures
epic: E10
traces_to: [BR-028, NFR-010]
depends_on: [US-019, US-021, US-023, US-024, US-025, US-028, US-049, US-066]
components: [PilotEvidence, OpsToolkit, PrimaryDatabase, pilot-metrics, Loan, LoanRenewal, ConditionRecord, Reservation]
priority: Must
estimate: L
status: Draft
---

# US-062: Loan volume, record quality, return timing and condition measures

**As a** product owner, **I want** loan volume, source, completion, return timing and condition measures, **so that** I can assess record quality and use.

## Acceptance Criteria
- [ ] Given real and test records for a stated period, when the `pilot-metrics` query runs, then it excludes test records and reports loan volume, including reconciled paper entries, and loan counts by loan source, reservation origin and entry mode. It reports these for the whole pilot and the final four weeks.
- [ ] Given loans that have fallen due, when on-time return is calculated, then results are shown separately against original and renewed due dates, with counts and percentages. Loans not yet due are left out. A return after the end of the due date is late, and unreturned or lost loans are not counted as returned on time.
- [ ] Given a month of loan records, when the north star measure is run, then it shows loans completed and returned on time, total loans due, the on-time percentage and loans still unreturned.
- [ ] Given returns and weekly stock checks, when record quality is calculated, then it shows loan recording completeness, returns through the app and condition coverage. Backdated returns are counted separately, and paper returns with no condition result remain in the condition coverage denominator.
- [ ] Given a measure with no valid denominator, or a period with missing records or missed or incomplete stock checks, when it is reported, then it shows "not measurable" or "incomplete" respectively, and no missing event is estimated.
- [ ] Given any metrics output, when it is inspected, then it contains no member names, contact details, membership references or free-text notes.

## Technical Notes
- `PilotEvidence` and the `OpsToolkit` `pilot-metrics` script run controlled operator queries on `PrimaryDatabase`. `/api/v1/pilot-metrics` is deferred and is not built here.
- This story creates the shared query framework used by US-063 to US-065: period selection, test exclusion, counts with percentages, and "not measurable" and "incomplete" states.
- Data: `Loan` (`source`, `entry_mode`, `return_entry_mode`, `original_due_date`, `due_date`, `returned_at`, `loss_recorded_at`, `is_exception`, `is_test`), `LoanRenewal`, `ConditionRecord`, `Reservation.origin`, and `PilotEvidence` of kind `stock_check` or `baseline`.
- Use actual event times and lending-point local dates.
- `Reservation.origin` is `member` or `staff_assisted`. Walk-ins are identified by `Loan.source = walk_in`.
- Operator access needs individual accounts, multi-factor authentication and access logs. Anonymised loan facts that are retained can still be counted, but may still be pseudonymous personal data.

## Tasks
- [ ] Add the `OpsToolkit` `pilot-metrics` framework with read-only data access, period selection, test exclusion and the shared result format.
- [ ] Add `PilotEvidence` queries for loan volume, loan source, reservation origin and member reservation share.
- [ ] Add due-date, on-time return and monthly north star queries, with tests for renewals, loans not yet due, losses and local date boundaries.
- [ ] Add recording completeness, returns-through-app and condition coverage queries, using `stock_check` evidence and including incomplete paper records.
- [ ] Add loss and damaged-return counts per 100 loans from `Loan` and `ConditionRecord`.
- [ ] Document each measure's definition, numerator, denominator, target and how to run it, and add tests for output privacy and the "not measurable" and "incomplete" states.

## Open Questions
- The member reservation share wording, "excluding volunteer-created walk-in records", does not say whether walk-ins leave only the numerator or also the denominator. Assumption: they remain in the denominator of all loans and never count in the numerator. This must be fixed before launch.
- Assumption: until decided before launch, `staff_assisted` reservations are shown separately, with the share calculated both with and without them in the numerator.
- Whether backdated returns count as app returns, and which due date decides on-time return, must be fixed before launch. Assumption: both versions are reported until then.
- Assumption: all targets and thresholds, including the loan volume target of 100, are confirmed after baseline research and fixed before launch. Whether a comparable on-time baseline exists is unknown.
- "Completion" is not defined separately. Assumption: it means loans with a recorded return, with recorded losses shown separately.
- Assumption: reconciliation exception loans that record real physical loans count in volume and are also shown separately. How unresolved `needs_review` paper events affect completeness is not settled; assumption: the period is marked "incomplete".
- Separating damage from wear and pre-existing faults needs manual review against baseline definitions, which do not yet exist. Assumption: the query reports `issue_noted` counts and does not classify them.
- How erased or anonymised records affect earlier results depends on the approved retention rules. How records are marked `is_test` is also not specified.
- Allocation integrity and block integrity have zero targets in PRD section 9, but no E10 story names them. Assumption: they are outside this story, and the product owner must confirm who reports them.
