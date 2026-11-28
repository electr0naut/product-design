---
id: US-015
title: Preview and import a tool inventory from CSV
epic: E02
traces_to: [BR-030, NFR-010]
depends_on: [US-008]
components: [Catalogue, WebClient, ApiService, PrimaryDatabase, JobRunner, POST /tool-imports, POST /tool-imports/{id}/commit, ToolImport, Tool, AuditEvent, Job]
priority: Should
estimate: L
status: Draft
---

# US-015: Preview and import a tool inventory from CSV

**As a** volunteer, **I want** to preview and import a tool inventory from CSV, **so that** I don't have to retype an existing list.

## Acceptance Criteria
- [ ] Given a CSV in the documented format, when a volunteer or coordinator uploads it, then a preview shows the proposed tools, errors by row and likely duplicates, and no tool is created.
- [ ] Given a valid preview that has not expired, when the user confirms it, then the previewed tools are created in one transaction, the result shows how many were created and the import is audited.
- [ ] Given a file that is unreadable, over the size or row limit or missing required columns, or that has invalid rows, when it is uploaded or confirmation is tried, then the problems are reported (by row where possible) and no tool is created. Commit is refused while any row is invalid (assumption, see Open Questions).
- [ ] Given an already committed import or a repeated confirmation, including two at once, when commit is requested, then no extra tools are created. Uploading the same file again shows a repeat-import warning before confirmation.
- [ ] Given an expired preview or a failure during commit, when the user confirms, then nothing is partly imported and the screen says whether anything was saved. Expired preview data is purged.
- [ ] Given cells that start like spreadsheet formulas or columns outside the documented tool fields, when the file is processed, then formulas are neutralised and extra columns are neither imported nor kept in the preview.

## Technical Notes
- `POST /tool-imports` uploads a multipart file and validates it. `POST /tool-imports/{id}/commit` confirms it.
- `ToolImport` stores `file_sha256`, `preview`, `status`, `expires_at` and `committed_at`. Lock it at commit so only one confirmation applies.
- Created tools follow the US-008 validation rules and `search_text` normalisation.
- Do not keep the raw file or log row contents. Staging uses synthetic data only (NFR-010).
- This story imports tools only. Member import is not specified.
- Per the PRD, this story becomes Must if manual setup would block the pilot.

## Tasks
- [ ] Add the `ToolImport` model and migration, and document the `Catalogue` CSV format with a synthetic example file.
- [ ] Add CSV parsing and validation in `Catalogue`, with size and row limits, row errors, formula neutralisation and likely-duplicate detection.
- [ ] Add `POST /tool-imports` with role checks, preview storage and the repeat-file warning.
- [ ] Add `POST /tool-imports/{id}/commit` with atomic `Tool` creation, repeat and expiry protection and `AuditEvent`.
- [ ] Add a `JobRunner` job that purges expired `ToolImport` preview data.
- [ ] Build the `WebClient` upload, preview, confirmation and result screens.
- [ ] Add tests for bad files, repeated and concurrent commits, rollback, expiry and role access to the import endpoints.

## Open Questions
- The columns, encoding and delimiter are not defined. Assumption: UTF-8 with comma or semicolon delimiters, required `name` and `category` and optional `description`.
- The PRD does not say whether valid rows may be imported when other rows fail. Assumption: all or nothing, so the user fixes the file and uploads it again.
- The rule for a likely duplicate is not defined. Assumption: a matching normalised name and category, within the file or against existing tools, gives a warning only, because identical tools are allowed.
- Assumption: a repeat of the same file warns but can be confirmed as a separate import.
- File size limit, row limit and preview expiry have no values yet.
- Assumption: the import assigns no labels and includes no safety text or photos. Labels are linked through US-008, so imported tools are unlabelled until then.
- Tool descriptions could contain personal data. Assumption: guidance tells users to remove it before upload. Confirm with the privacy adviser whether a real inventory import must wait for Gate B.
- The `JobRunner` foundation is not assigned to a particular story. Assumption: it exists first.
- If the estimate grows after the format is agreed, split the work into upload with preview and confirmed commit.
