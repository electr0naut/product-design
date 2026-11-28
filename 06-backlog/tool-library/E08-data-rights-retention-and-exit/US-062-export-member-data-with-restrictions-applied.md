---
id: US-062
title: Export member data with restrictions applied
epic: E08
traces_to: [BR-021, NFR-005, NFR-006]
depends_on: [US-005, US-054, US-055, US-060]
components: [Privacy Operations Module, Privacy API, "/api/exports/{dataset}", "/api/export-files/{id}", Member, UserAccount, DataRequest, Object Store, AuditEvent, Job Worker, Web Client]
creates: []
priority: Should
estimate: M
status: Draft
---

# US-062: Export member data with restrictions applied

**As a** lending-point administrator, **I want** to export member data in a portable format with restrictions applied, **so that** we can move services safely.

## Acceptance Criteria
- [ ] Given I have an MFA-verified administrator session, when I export member data, then I get a documented, machine-readable file with exportable members, including those without accounts, with a stable ID, name, contact type and value, membership reference and status, adult eligibility with its recorded time, and preferred language.
- [ ] Given a member is restricted or blocked, when exported, then the controller's export rule is applied, and any included record carries its privacy state so the next service can keep the restriction.
- [ ] Given a member's data has been erased, when exported, then no erased data appears.
- [ ] Given account data exists, when exported, then no password hashes, session or account tokens, MFA secrets or recovery codes are included.
- [ ] Given a privacy state changes after an export is requested but before it is generated, when the job runs, then it applies the latest state. If generation fails, no partial file can be downloaded.
- [ ] Given a user without an MFA-verified administrator session, or an expired export, when a request or download is attempted, then it is refused. Each generation and download is audited without personal data in logs.

## Technical Notes
- `POST /api/exports/{dataset}` with `dataset=members`.
- Uses the shared privacy-state query functions at generation time, with an export purpose.
- Only the fields listed in PRD §6.2 and approved for export are included, using an allow-list.
- Reuses the export job, expiry, formula neutralisation and download auditing. The IDs match those in US-061.

## Tasks
- [ ] Add the members dataset to the Privacy Operations Module and `/api/exports/{dataset}`, with a field allow-list over Member and UserAccount.
- [ ] Apply privacy states at generation time in the Job Worker, carry the state into the file and report omitted record counts.
- [ ] Document the format, including what each privacy state requires of the recipient.
- [ ] Add the Web Client member export action with a warning that the file contains personal data.
- [ ] Add tests for restrictions, erasure, secret exclusion, state changes during export, formula neutralisation and authorisation.

## Open Questions
- The controller must decide whether restricted and blocked members are left out or included with a state marker. Assumption: until then they are left out, and the export reports only how many were omitted.
- Assumption: the format is UTF-8 CSV with a field description.
- Assumption: account roles and permissions are not part of the member export, and volunteer or administrator accounts with no member record are left out.
- Changes to an already downloaded file, such as a later restriction or erasure, are handled outside the product under the controller's procedure.
- Assumption: DataRequest is read only to confirm the scope of restrictions. The request history itself is not exported.
