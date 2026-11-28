---
id: US-060
title: Log support and onboarding time by category
epic: E09
traces_to: [BR-032, NFR-015]
depends_on: []
components: []
creates: []
priority: Must
estimate: S
status: Draft
---

# US-060: Log support and onboarding time by category

**As a** product owner, **I want** to log time and category for each support request and onboarding activity, **so that** effort can be compared with the plan.

## Acceptance Criteria
- [ ] Given a support request or onboarding activity, including one in Discovery, when it is logged in the manual log, then the entry has the date it happened, the type (support or onboarding), a category, the minutes spent, who recorded it and an optional short note.
- [ ] Given logged entries and the Discovery plan, when the product owner reviews a period, then hours are totalled by type and category for each lending point and compared with the planned effort.
- [ ] Given an entry with no category or no positive number of minutes, or a known activity that was not logged, when the period is reviewed, then it is marked incomplete. Missing time is not estimated or counted as zero.
- [ ] Given a category or period with no planned figure to compare against, when the comparison is shown, then it says "not measurable" and still reports the logged hours.
- [ ] Given a request that involves a member, when it is logged, then the entry holds no unnecessary member data, such as names, contact details or health information, and access to the log is limited to named people.

## Technical Notes
- This is not software work for the pilot: the technical design's build reduction uses a spreadsheet and defers `/support-logs` and `SupportLogEntry`. No component, endpoint or data entity is added.
- The `SupportLog` module created by US-030 serves contact information. This story does not use or change it.
- Columns follow the fields of the deferred `SupportLogEntry` (category, minutes, time of the activity, note and recorder) plus the support or onboarding type, so that a later move stays simple.
- It has no build dependency, because logging starts in Discovery, before any software exists.

## Tasks
- [ ] Create the spreadsheet template with required fields, a fixed category list, positive-minute checks and a note warning against member data.
- [ ] Add period totals by type, category and lending point, with the plan comparison and the incomplete and "not measurable" states.
- [ ] Write short instructions covering the owner, who may access the log, when to record, how to correct an entry and how often to review.
- [ ] Test the sheet with synthetic entries, including missing fields and a missing plan figure, then start the Discovery log.

## Open Questions
- Using a spreadsheet is a design build reduction that is subject to Gate A and privacy review. If an in-app log is later required, it needs a new estimate and this story must be revisited.
- Discovery is proposed to start on 2026-11-30, so the log is needed by then if that date is approved. This story does not approve Discovery spending.
- The category list is not defined. Assumption: the product owner fixes a short list before the first entry and records any later change.
- The Discovery plan figures are not yet set. The PRD planning target is about 0.5 h a month per paying point and 0.25 h per free point, with a limit on or removal of the free tier otherwise. Assumption: onboarding effort is compared separately against its own planned figure.
- Who the support owner is (the product owner unless reassigned), where the spreadsheet is hosted, who may access it and how long it is kept are not settled. The provider's data location and terms need checking, and the controller or privacy adviser must settle retention before any personal data is logged.
- Assumption: the recorder is identified by name or role in the sheet. This is personal data about staff or volunteers and should be covered by the privacy review.
