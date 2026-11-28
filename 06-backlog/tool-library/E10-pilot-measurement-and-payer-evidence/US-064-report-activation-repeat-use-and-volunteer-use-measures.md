---
id: US-064
title: Report activation, repeat-use and volunteer-use measures
epic: E10
traces_to: [BR-028, NFR-010]
depends_on: [US-002, US-003, US-005, US-007, US-008, US-017, US-019, US-021, US-023, US-024, US-039, US-045, US-062, US-066]
components: [PilotEvidence, OpsToolkit, pilot-metrics, rights-erase, RecordsDataControl, PrimaryDatabase, Account, AuthSession, AuditEvent, Member, Tool, Reservation, Loan]
creates: []
priority: Must
estimate: L
status: Draft
---

# US-064: Report activation, repeat-use and volunteer-use measures

**As a** product owner, **I want** activation, repeat-use and volunteer-use measures, **so that** I can see whether people take up the application.

## Acceptance Criteria
- [ ] Given an agreed inventory count and onboarding date, when activation is reported, then it shows the share of that inventory catalogued within 7 days of onboarding and whether a first real loan happened in that time, against targets of at least 80% and at least one loan.
- [ ] Given newly onboarded members, when 30-day activation is reported, then only members with a full 30-day window are in the denominator. It shows those who reserved or borrowed within the window, against a target of at least 40%.
- [ ] Given a shift list, when volunteer use is reported, then for day 1, days 2–7 and days 8–30 it shows the share of volunteers with a shift in that window who have an attributed app action while on duty, against 80% in each window. A window with no scheduled volunteers shows "not measurable".
- [ ] Given eligible members with a first loan, when repeat use is reported, then it shows those who borrowed again within 60 days, counting only members whose 60-day window has ended. Day 1, 7 and 30 return is descriptive, with no target.
- [ ] Given missing inventory or shift inputs, or activity records that are unavailable or removed under retention rules, when measures run, then the affected result shows "incomplete" or "not measurable" and is not estimated.
- [ ] Given any output or a completed erasure, when evidence is checked, then outputs contain only aggregate counts and percentages, test records are excluded, and `PilotEvidence` shift data linked to the erased person is removed or scrubbed under the approved rule.

## Technical Notes
- Extends the `pilot-metrics` operator script. `GET /pilot-metrics` stays deferred.
- Reads `PrimaryDatabase`: `Member`, `Account`, `AuthSession`, `AuditEvent`, `Tool`, `Reservation` and `Loan`, including recording-user references such as `checked_out_by` and `returned_by`.
- The shift list is stored as `PilotEvidence` (`shift`), using opaque account IDs and no names. These IDs may still be personal data.
- `rights-erase` and the `RecordsDataControl` retention job from US-045 are extended to cover shift data.
- Measures use first-party operational records only, with no optional trackers.

## Tasks
- [ ] Extend the `pilot-metrics` input in `OpsToolkit` to load the agreed inventory count, onboarding date and name-free shift list into `PilotEvidence`.
- [ ] Add installation and member 30-day activation queries to `pilot-metrics` over `Tool`, `Member`, `Reservation` and `Loan`.
- [ ] Add volunteer-use queries to `PilotEvidence`, matching shifts to actions attributed to an `Account` in `AuditEvent` and operational records.
- [ ] Add 60-day second-borrow and descriptive day 1, 7 and 30 return queries using `Loan` and `AuthSession`.
- [ ] Extend `rights-erase` and the retention handling in `RecordsDataControl` for shift data in `PilotEvidence`.
- [ ] Add synthetic-data tests for `pilot-metrics` covering incomplete windows, no shifts, time zone boundaries, test and anonymised records, and erasure.

## Open Questions
- "Onboarding" and "newly onboarded member" are not defined. Assumption: the product owner enters the site's onboarding date, and a member's window starts at `Member.created_at`. Define "eligible members" for the second-borrow measure before launch, including how later changes to eligibility count.
- Who agrees the inventory count, and whether retired tools count, is not settled. Assumption: it is fixed before launch.
- Which actions count as app use on duty is not defined, nor whether "by day 1" runs from each volunteer's first day or the site's onboarding date. Assumption: any attributed desk write during a recorded shift counts, and windows run from the site's onboarding date. Fix both before launch.
- `AuditEvent` does not cover every action, and `AuthSession` may not keep enough history for day 1, 7 and 30 return. The design does not require sign-in or activity history to be kept. Assumption: report this only where retention rules permit and records exist, and add no new tracking.
- The second-borrow target will be set after past frequency is known. The follow-up for first loans made by pilot end is about 2027-06-22.
- The lawful basis and retention for shift and activity data need privacy review before real data. Assumption: use of these records for pilot measurement is allowed only if the controller approves it, and how restriction or objection affects inclusion is the controller's decision.
