---
id: US-060
title: Log support and onboarding time by category
epic: E09
traces_to: [BR-032, NFR-015]
depends_on: []
components: [SupportLog]
priority: Must
estimate: S
status: Draft
---

# US-060: Log support and onboarding time by category

**As a** product owner, **I want** to log time and category for each support request and onboarding activity, **so that** effort can be compared with the plan.

## Acceptance Criteria
- [ ] Given a support request or onboarding activity, when the person doing the work logs it in the spreadsheet, then the entry records category, minutes spent, when it happened and who recorded it.
- [ ] Given logged entries and a Discovery plan, when the product owner reviews a period, then hours are totalled by category and shown against the planned figures. Where no planned figure exists, the comparison says so.
- [ ] Given an entry with no category or time, or with zero, negative or non-numeric minutes, when the log is checked, then it is flagged and the affected totals are marked incomplete. Missing values are not estimated.
- [ ] Given Discovery has started and the application is not available, when support or onboarding work happens, then it can be logged manually, and the same log can continue through the pilot.
- [ ] Given someone records a request, when they follow the logging instructions, then the log holds no member names, contact details, health details or other unnecessary personal data, and access is limited to named people.
- [ ] Given the support owner is away, when the fallback person handles a request, then they can log it under their own name using the same categories and instructions.

## Technical Notes
- The technical design's build reduction uses a spreadsheet and defers `/support-logs`. This story builds no endpoint, screen or database entity. `SupportLogEntry` stays deferred.
- The spreadsheet fields follow `SupportLogEntry`: category, minutes, time of the activity, optional note and recorder.
- It supports the `SupportLog` responsibility for time logging and needs no software from other stories.
- PRD planning target: about 0.5 h a month per paying point and 0.25 h per free point, or limit or remove the free tier.
- Time logging starts in Discovery, proposed from 2026-11-30, so this is needed ahead of the MVP build.

## Tasks
- [ ] Create a `SupportLog` spreadsheet template with required fields, category choices and entry checks, containing no real data.
- [ ] Add `SupportLog` period totals by category, with plan comparison and incomplete markers.
- [ ] Write the `SupportLog` logging instructions, covering what to record, data to leave out, access, fallback recording and use of the log for onboarding work.
- [ ] Test the `SupportLog` template with invented entries, including missing and invalid values and a period with no planned figure, and record the totals check.

## Open Questions
- The spreadsheet defers an in-app log subject to Gate A and privacy review. Because logging starts before Gate A, assumption: the manual log is used from Discovery, and the longer-term choice is confirmed at those reviews. If an in-app log is required, it needs a new estimate.
- Categories are not defined. Assumption: the product owner agrees a short list, separating support from onboarding, before the first entry.
- The planned hours by category, review period and rule for whether a pilot point counts as paying or free are not settled.
- The spreadsheet tool, storage location, access list, retention period and any data location or processor review are undecided. The controller's role for any personal data in the log, including recorder names, needs confirmation.
- Assumption: logging this story's template and instructions in the repository is acceptable, while the filled log is kept outside it.
- If the proposed 2026-11-30 start is missed or the template is not ready, assumption: entries are noted with the same fields and copied in later. Time that was never recorded stays marked as missing.
