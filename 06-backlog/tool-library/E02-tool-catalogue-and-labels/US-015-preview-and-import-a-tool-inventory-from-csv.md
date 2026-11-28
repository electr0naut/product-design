---
id: US-015
title: Preview and import a tool inventory from CSV
epic: E02
traces_to: [BR-030, NFR-010]
depends_on: [US-002, US-003, US-007, US-008]
components: [Catalogue, JobRunner, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, POST /tool-imports, POST /tool-imports/{id}/commit, ToolImport, Tool, Job, AuditEvent]
creates: [POST /tool-imports, POST /tool-imports/{id}/commit, ToolImport]
priority: Should
estimate: L
status: Draft
---

# US-015: Preview and import a tool inventory from CSV

**As a** volunteer, **I want** to preview and import a tool inventory from CSV, **so that** I don't have to retype an existing list.

## Acceptance Criteria
- [ ] Given a valid CSV of tools, when a volunteer or coordinator uploads it, then a preview shows the rows to be created and any likely duplicates, and no tool is created yet.
- [ ] Given invalid rows or a file that is malformed or over the limits, when it is validated, then problems are reported by row where possible, or for the whole file. Nothing is imported, and an import with errors cannot be committed.
- [ ] Given a valid, unexpired preview, when staff confirm it, then all its tools are created in one transaction with an audit event. If any write fails, none is created.
- [ ] Given a committed import, when the confirmation is repeated or sent twice at once, then no extra tools are created. When the same file is uploaded again, then a repeat-import warning is shown before confirmation.
- [ ] Given a CSV with columns outside the allowed tool fields, such as member details, when it is uploaded, then the file is refused and those values are neither stored nor logged.
- [ ] Given cells that could run as spreadsheet formulas, when the file is previewed and imported, then they are neutralised. A member session is refused, and an expired preview cannot be committed and its stored rows are purged.

## Technical Notes
- `POST /tool-imports` is a multipart upload. It stores a `ToolImport` with `file_sha256`, a `preview` of rows, errors and likely duplicates, a `status` and `expires_at`.
- `POST /tool-imports/{id}/commit` locks the import, checks its status and expiry, then creates `Tool` rows through the `Catalogue` service.
- Limit file size and row count. Keep file content out of logs and error monitoring.
- A `Job` in `JobRunner` purges expired previews.
- The import covers tools only. It assigns no labels, publishes no safety text and imports no members. Labels are linked afterwards through US-008.

## Tasks
- [ ] Add the `ToolImport` migration in `PrimaryDatabase`.
- [ ] Add CSV parsing in `Catalogue` with an allowed-column list, limits, formula neutralisation and row errors.
- [ ] Add `POST /tool-imports` in `ApiService`, with likely-duplicate and repeated-file detection and the staff-only policy.
- [ ] Add `POST /tool-imports/{id}/commit` with an atomic, repeat-safe transaction and `AuditEvent`, with concurrency tests.
- [ ] Add the preview expiry and purge `Job` in `JobRunner`.
- [ ] Build upload, preview, error and confirmation screens in `WebClient` with `Localisation` keys.

## Open Questions
- This is a Should that becomes Must if manual setup would block the pilot. The inventory size and that decision need confirming in Discovery. If it becomes Must, it cannot be cut.
- The CSV format is not defined. Assumption: UTF-8 with the columns name, category and optional description, where name and category are required. A downloadable template and other delimiters or encodings are not settled.
- The size limit, row limit and preview expiry period are not set.
- The rule for likely duplicates is not defined. Assumption: the same normalised name and category, within the file or against existing tools. It warns only, because identical tools are valid.
- Assumption: staff can confirm a file despite duplicate or repeat-file warnings. Excluding single rows means correcting the file and uploading it again.
- Refusing files with extra columns is an assumption made for data minimisation. It cannot detect personal data typed into allowed fields, so the screen should tell staff not to include any.
- A member import is not specified. It would need a new story, data cleaning, a notice and Gate B.
