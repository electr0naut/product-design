---
id: US-062
title: Report loan volume, source, completion, return timing and condition measures
epic: E10
traces_to: [BR-028, NFR-010]
depends_on: [US-007, US-017, US-019, US-021, US-023, US-024, US-025, US-028, US-049, US-066]
components: [PilotEvidence, OpsToolkit, pilot-metrics, PrimaryDatabase, LendingPoint, Reservation, Loan, LoanRenewal, ConditionRecord, BackdatedEvent, ReconciliationException]
creates: [pilot-metrics]
priority: Must
estimate: L
status: Draft
---

# US-062: Report loan volume, source, completion, return timing and condition measures

**As a** product owner, **I want** loan volume, source, completion, return timing and condition measures, **so that** I can assess record quality and use.

## Acceptance Criteria
- [ ] Given a pilot period, when `pilot-metrics` runs, then it reports real loan volume, including reconciled paper entries. Per month, it shows loans completed and returned on time with total loans due, the on-time percentage and loans still unreturned. Test records are excluded.
- [ ] Given member-created, staff-assisted and walk-in loans, when source measures run, then each source is counted separately. Member reservation share is shown for the whole pilot and the final four weeks, and volunteer-created walk-ins never count as member reservations.
- [ ] Given returns and stock checks, when completion measures run, then the output shows loan recording completeness, the share of completed returns checked in through the app, and condition coverage. Paper records with missing condition data count as incomplete. A loan closed by a loss outcome is not counted as a return.
- [ ] Given renewed loans, backdated entries and loans not yet due, when on-time return is calculated, then actual event times are used, results are shown against both original and renewed due dates, and loans not yet due are left out of the denominator.
- [ ] Given a measure with no valid denominator, or a period with missing records or skipped stock checks, when it is reported, then it shows "not measurable" or "incomplete" respectively, and no missing event is estimated.
- [ ] Given any output, when it is produced, then percentages appear with their counts, and there are no member names, contact details, free-text notes or member-level rows.

## Technical Notes
- Following the design's build reduction, measures come from the controlled `pilot-metrics` operator script in `OpsToolkit`, using the `PilotEvidence` module. `GET /pilot-metrics` is deferred. This is not a customer report (BR-034).
- Reads `PrimaryDatabase`: `Loan` (`source`, `original_due_date`, `due_date`, `returned_at`, `entry_mode`, `return_entry_mode`, `loss_recorded_at`, `is_exception`, `is_test`), `Reservation` (`origin`, `is_test`), `LoanRenewal`, `ConditionRecord`, `BackdatedEvent`, `ReconciliationException`, and the `LendingPoint` time zone.
- Stock check results come from the `PilotEvidence` entity (`stock_check`). Baselines and aggregate results use the same entity (`baseline`, `metric_snapshot`).
- Condition results also support losses and damaged returns per 100 loans.
- Operator infrastructure access uses individual accounts with MFA and is logged. Measures use first-party records only, with no optional trackers.

## Tasks
- [ ] Add the `pilot-metrics` command in `OpsToolkit`, with period selection, test-record exclusion and a shared count, percentage, "not measurable" and "incomplete" output format.
- [ ] Add a validated operator input in `pilot-metrics` that stores typed, name-free `baseline` records in `PilotEvidence`.
- [ ] Add loan volume, monthly on-time completion and source and reservation share queries to `PilotEvidence`.
- [ ] Add recording completeness, app returns, condition coverage, and loss and damaged-return queries to `PilotEvidence`.
- [ ] Add on-time return queries covering `LoanRenewal`, backdated times, time zone boundaries and loans not yet due.
- [ ] Save aggregate `metric_snapshot` records from `pilot-metrics`, recording the period, definitions used and completeness.
- [ ] Add synthetic-data tests for `pilot-metrics` covering empty denominators, skipped checks, exceptions, anonymised members and output without personal data.

## Open Questions
- Assumption: this story creates the `pilot-metrics` script because it is the first measurement story that needs it. US-063 to US-065 extend it.
- The member reservation share denominator is ambiguous: "excluding volunteer-created walk-in records" may remove walk-ins from the numerator only or also from the denominator. Whether staff-assisted advance bookings count is also open. Assumption: show the counts for each reading. The product owner fixes both definitions before launch.
- Whether backdated returns count as returns through the app must be fixed before launch. Assumption: show the result both ways until then.
- Which due date decides on-time return must be fixed before launch. The monthly and threshold figures stay shown against both until then.
- Assumption: a loan lost before or after its due date is shown separately and is not counted as returned on time. How it affects the on-time denominator is not settled.
- The pilot period boundaries and how an unresolved exception loan counts are not settled. Assumption: dates are configurable in lending-point local time, and exception loans are counted as physical loans and also shown separately.
- Separating wear and pre-existing faults from damage needs a person's review, and `ConditionRecord` has no field for it. Assumption: the script gives counts of returns with an issue noted and of losses, and the classification is done by hand using baseline definitions. No fault is assigned automatically.
- No endpoint or screen sets `is_test`. Assumption: the way test records are marked is agreed before real loans start.
- Section 9 also lists allocation and block integrity, volunteer and member ease surveys, preference, running cost and reliability. No E10 story names them. Assumption: they are tracked manually or from operations records, and the product owner assigns an owner before launch.
- Retention for aggregate snapshots and baselines is not settled. The controller must set it before Gate B.
