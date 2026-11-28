---
id: US-061
title: Export loan data in a portable format
epic: E08
traces_to: [BR-021, NFR-005]
depends_on: [US-028, US-029, US-030, US-031, US-044, US-054, US-055, US-060]
components: [Privacy Operations Module, Privacy API, "/api/exports/{dataset}", "/api/export-files/{id}", Loan, ConditionRecord, Acknowledgement, LoanTextVersion, ToolSafetyVersion, CorrectionOrDispute, Tool, Member, Object Store, AuditEvent, Job Worker, Web Client]
creates: []
priority: Should
estimate: M
status: Draft
---

# US-061: Export loan data in a portable format

**As a** lending-point administrator, **I want** to export loan data in a portable format, **so that** our lending history survives an exit.

## Acceptance Criteria
- [ ] Given I have an MFA-verified administrator session, when I export loan data, then I get documented, machine-readable files with all exportable retained loans, including open ones, with source, event and entry times, due and return dates, condition records and stable IDs linking them to tools and members.
- [ ] Given loans have corrections, disputes or acknowledgements, when exported, then original and current values stay distinguishable, and each acknowledgement links to the exact text versions shown. A missing acknowledgement stays missing.
- [ ] Given data has been erased, or is restricted or blocked, when exported, then erased data does not reappear and restricted or blocked data follows the controller's declared export rule.
- [ ] Given free text could be read as a spreadsheet formula, when exported to CSV, then it is neutralised.
- [ ] Given any file in the set fails to generate, when I check the export, then it is not shown as complete and no partial set can be downloaded.
- [ ] Given a user without an MFA-verified administrator session, or an expired export, when a request or download is attempted, then it is refused. Each generation and download is audited.

## Technical Notes
- `POST /api/exports/{dataset}` with `dataset=loans`.
- Reads use the shared privacy-state query functions with an export purpose.
- Related LoanTextVersion and ToolSafetyVersion content is included so the history stays readable after exit.
- Reuses the export job, expiry and download auditing.

## Tasks
- [ ] Add the loans dataset to the Privacy Operations Module and `/api/exports/{dataset}`, covering Loan and ConditionRecord with privacy-state rules.
- [ ] Add Acknowledgement, LoanTextVersion, ToolSafetyVersion and CorrectionOrDispute files with stable links.
- [ ] Package the files in the Job Worker so that only a complete set reaches the Object Store, and document the format.
- [ ] Add the Web Client loan export action.
- [ ] Add tests for completeness, links, privacy states, erasure, formula neutralisation and partial failure.

## Open Questions
- Assumption: the export is a ZIP of UTF-8 CSV files with a field description.
- The controller must decide how restricted and blocked records appear: left out, pseudonymised or included for the exit. Assumption: until then they are left out, and the export reports how many records were omitted.
- Assumption: members appear only as stable IDs, and names and contacts come from US-062. It is not settled whether staff are shown by ID or name.
- It is not settled whether reservations, safety reports, tool status events and warnings belong in the "loan data" export. Assumption: they are not included. The owner should confirm the exit still meets BR-021.
