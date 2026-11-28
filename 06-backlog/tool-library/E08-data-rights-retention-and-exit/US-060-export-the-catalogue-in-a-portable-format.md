---
id: US-060
title: Export the catalogue in a portable format
epic: E08
traces_to: [BR-021, NFR-005]
depends_on: [US-003, US-007, US-053]
components: [Privacy Operations Module, Privacy API, "/api/exports/{dataset}", "/api/export-files/{id}", Tool, ToolSafetyVersion, Object Store, AuditEvent, Job, Job Worker, IdempotencyKey, Web Client]
creates: ["/api/exports/{dataset}"]
priority: Should
estimate: M
status: Draft
---

# US-060: Export the catalogue in a portable format

**As a** lending-point administrator, **I want** to export the catalogue in a portable format, **so that** we can reuse our inventory elsewhere.

## Acceptance Criteria
- [ ] Given I have an MFA-verified administrator session, when I export the catalogue, then I can download a documented, machine-readable file with every tool, including retired ones, with its label code, name, category, description, lifecycle state and Spanish and Catalan safety text.
- [ ] Given tool text begins with a character that a spreadsheet could run as a formula, when the CSV is generated, then it is neutralised.
- [ ] Given a tool has no safety text yet, when it is exported, then it is included with those fields empty. An empty catalogue produces a valid file with headers only.
- [ ] Given a user without an MFA-verified administrator session, or an expired export, when a request or download is attempted, then it is refused.
- [ ] Given generation succeeds or fails, when I check it, then the export is audited, a failure is never shown as complete and a retry with the same key creates no duplicate.

## Technical Notes
- `POST /api/exports/{dataset}` with `dataset=catalogue`, then download through `GET /api/export-files/{id}`.
- Reuses the export job, Object Store, expiry and download auditing from US-053.
- The export contains no staff identities.

## Tasks
- [ ] Add `/api/exports/{dataset}` to the Privacy API for the catalogue dataset, using the existing export job and expiry in the Job Worker.
- [ ] Build the catalogue serialiser in the Privacy Operations Module from Tool and ToolSafetyVersion, with formula neutralisation.
- [ ] Document the file format and field meanings.
- [ ] Add the Web Client export action and download state.
- [ ] Add tests for completeness, formula neutralisation, authorisation, expiry and retry.

## Open Questions
- Assumption: the format is UTF-8 CSV with a field description. No format or compatibility with the US-012 CSV import is specified.
- Assumption: only the current safety text version is exported, without earlier versions.
- Assumption: tool photos are not included. Whether a portable exit needs them is not settled.
- If a switching or export duty applies to the pilot, US-060 to US-062 are promoted to Must and need a new estimate. Until they are built, T-17 provides the manual export.
