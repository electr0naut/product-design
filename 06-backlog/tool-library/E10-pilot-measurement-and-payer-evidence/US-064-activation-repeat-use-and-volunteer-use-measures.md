---
id: US-064
title: Activation, repeat-use and volunteer-use measures
epic: E10
traces_to: [BR-028, NFR-010]
depends_on: [US-002, US-005, US-008, US-019, US-021, US-023, US-024, US-062]
components: [PilotEvidence, OpsToolkit, PrimaryDatabase, pilot-metrics, Account, AuthSession, Member, Tool, Reservation, Loan, AuditEvent]
priority: Must
estimate: L
status: Draft
---

# US-064: Activation, repeat-use and volunteer-use measures

**As a** product owner, **I want** activation, repeat-use and volunteer-use measures, **so that** I can see whether people take up the application.

## Acceptance Criteria
- [ ] Given an agreed inventory count and onboarding date, when activation is run, then it shows the count and percentage of that inventory catalogued within 7 days (target at least 80%) and whether a first real loan occurred within those 7 days.
- [ ] Given newly onboarded members, when 30-day activation is run, then only members with a full 30-day window are in the denominator, and it shows how many reserved or borrowed within that window (target at least 40%).
- [ ] Given a shift list and attributed actions, when volunteer use is run, then it shows day 1, days 2–7 and days 8–30 separately (target at least 80% each). Only volunteers with a shift in a window count in it, and a window with none shows "not measurable".
- [ ] Given eligible members' loan records, when repeat use is run, then it shows second borrows within 60 days as counts and percentages without a pass target. Members whose 60-day window is still open and who have not yet borrowed again are shown as pending, not as failures.
- [ ] Given sign-in and activity records for member day 1, 7 and 30 return, when they are missing or retention rules do not permit their use, then the measure shows "incomplete" or is withheld with the reason. No activity is estimated and no optional tracker is used.
- [ ] Given test data or any output from these measures, when results are produced, then test records are excluded and the output contains only aggregates, with no names, contact details or per-person rows.

## Technical Notes
- `PilotEvidence` and the `OpsToolkit` `pilot-metrics` framework from US-062 run controlled operator queries on `PrimaryDatabase`. `/api/v1/pilot-metrics` is deferred.
- Data: `Account`, `AuthSession`, `Member`, `Tool.created_at`, `Reservation` and `Loan` (including origin, dates and `is_test`), and attributed `AuditEvent` records.
- The agreed inventory count and onboarding date can be held as `PilotEvidence` kind `baseline`, and shift lists as kind `shift`. Shift data uses opaque account IDs, not names.
- Use first-party records only. The PRD proposes following up second borrows around 2027-06-22 for first loans made by the end of the pilot.

## Tasks
- [ ] Define typed `PilotEvidence` data for shift lists and activation inputs, and add an `OpsToolkit` load command with a dry run and no names.
- [ ] Add inventory and first-loan activation and member 30-day activation queries, with tests for incomplete windows and date boundaries.
- [ ] Add the volunteer-use query matching `shift` evidence to attributed `AuditEvent` records, with tests for each window and "not measurable".
- [ ] Add second-borrow and member day 1, 7 and 30 return queries, including pending, "incomplete" and withheld states.
- [ ] Document the definitions and run procedure, and test test-record exclusion and aggregate-only output.

## Open Questions
- "Onboarded" and the start of each window are not defined for the lending point, members or volunteers. Assumption: the product owner fixes each start event, and what day 1 means, before launch.
- "Using the app on duty" is not defined. Assumption: at least one attributed `AuditEvent` during a scheduled shift counts. Read-only use may not be recorded, so this could understate use.
- Who supplies the shift list, what shift times it holds and how late shift changes are handled are not settled.
- Whether `staff_assisted` reservations and assisted members count towards activation is not settled. Assumption: they are included and also shown separately.
- Whether cancelled or missed reservations count as having reserved is not settled. Assumption: they count and are also shown separately.
- Which members are "eligible" for the second-borrow measure is not defined. Assumption: members with a first real loan by the end of the pilot, subject to retention and processing decisions. The target is set after past borrowing frequency is known.
- `AuthSession` retention is not specified, and sessions lasting several days may not show each return. Assumption: day 1, 7 and 30 return stays "incomplete" unless first-party records can show it.
- The controller must decide how restriction, objection, erasure and retention affect these queries.
- Volunteer and member ease surveys, preference and continuation, and NPS are in PRD section 9 but not in this story's scope. Assumption: the product owner collects them manually.
