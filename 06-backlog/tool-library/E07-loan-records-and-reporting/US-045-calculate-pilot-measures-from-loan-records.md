---
id: US-045
title: Calculate pilot measures from loan records
epic: E07
traces_to: [BR-012, NFR-006]
depends_on: [US-003, US-016, US-020, US-022, US-029, US-030, US-031, US-041, US-043, US-044]
components: [Web Client, API Application, Records Module, Identity Module, Localisation Module, /api/pilot-measures, Loan, ConditionRecord, Reservation, Allocation, LendingRules, ReminderDelivery, ConflictRecord, Member, Tool, UserAccount, AuditEvent]
creates: [/api/pilot-measures]
priority: Should
estimate: XL
status: Draft
---

# US-045: Calculate pilot measures from loan records

**As a** lending-point administrator, **I want** pilot measures calculated from loan records, **so that** I can review results without manual tallies.

## Acceptance Criteria
- [ ] Given loan records for a month, when I open the pilot measures, then I see loans returned on time together with total loans due, the on-time percentage and loans still out, using the lending point's time zone.
- [ ] Given member reservations, volunteer-assisted reservations and walk-ins, when the reservation share is calculated, then walk-ins are not counted as member reservations, assisted reservations are reported separately, and results cover both the final four weeks and the whole pilot.
- [ ] Given reminder and conflict records, when measures are calculated, then due-reminder acceptance is reported with timeliness, bounces and borrowers without email, provider acceptance is not called delivery, and outage-created conflicts are reported separately from other double allocations.
- [ ] Given a measure with a zero denominator, or one that needs data the product does not hold (such as a physical check), when it is shown, then it is marked as not measurable or needing the manual method, never as 0%, 100% or a met target.
- [ ] Given any result, when it is returned, then percentages come with their counts, and the response contains no names, contact details, member identifiers or per-person rankings.
- [ ] Given a user who is not an administrator with a verified second factor, when they request `/api/pilot-measures`, then the request is refused and logged.

## Technical Notes
- The Records Module calculates measures from operational records for `GET /api/pilot-measures` (Adm+MFA). There are no optional trackers or analytics profiles.
- Sources include `Loan`, `ConditionRecord`, `Reservation` (`created_by_role`), `ReminderDelivery` (`scheduled_at`, `accepted_at`, `bounced_at`, `status`) and `ConflictRecord` (`outage_created`).
- Dates and due-date boundaries use the time zone in `LendingRules`.
- Task times come from US-033 if it is built, and are outside this story.
- Physical completeness needs the weekly manual check (T-13). Volunteer use needs a duty roster, which is not in the data model.

## Tasks
- [ ] Define each measure's numerator, denominator, period and data source in a spec, marking those that stay manual (Records Module).
- [ ] Add loan volume, on-time and return-condition calculations with boundary-date tests (Records Module, Loan, ConditionRecord, LendingRules).
- [ ] Add reservation share calculations that separate assisted reservations (Records Module, Loan, Reservation).
- [ ] Add reminder acceptance and double-allocation calculations (Records Module, ReminderDelivery, ConflictRecord, Allocation).
- [ ] Add the agreed activation, loss and damage, and repeat-borrowing calculations (Records Module, Member, Tool, Loan, ConditionRecord).
- [ ] Add the endpoint with MFA enforcement, an aggregate-only response and refusal logging (API Application, Identity Module, /api/pilot-measures, AuditEvent).
- [ ] Build the measures screen with counts, percentages and not-measurable states in both languages (Web Client, Localisation Module).

## Open Questions
- This is bigger than 3 days. Proposed split: (a) endpoint, access control, screen and loan measures; (b) reservation share; (c) reminder and conflict measures; (d) activation, loss and damage, and repeat-borrowing measures.
- The exact set of measures in this story is not settled. If this story is not built, T-13 applies.
- Whether assisted reservations count towards the 40% target is open. Assumption: report them separately and exclude them from the member reservation share.
- `Member` and `Tool` have no creation or onboarding time in the data model, and the agreed inventory list is not stored. Assumption: member activation and catalogue activation stay manual until the design settles these sources.
- "Eligible due reminder" is not fully defined, including the treatment of `unknown`, `suppressed`, `cancelled`, `no_email` and immediately sent reminders.
- The pilot start and end dates, month boundaries, the treatment of loans not yet due, and the effect of corrected due dates on on-time results are not defined. The design also has no setting for the pilot dates.
- "Losses and damage" uses baseline definitions that do not exist yet. The data model has no explicit loss record, and an `issue` condition is not necessarily damage.
- The design does not say how double allocations are identified among `ConflictRecord` entries, or how they are reconciled with the weekly check and incident log.
- It is undecided how records that are restricted, blocked or erased count in aggregates. Small aggregate counts could identify someone. No suppression rule is set for this administrator view.
