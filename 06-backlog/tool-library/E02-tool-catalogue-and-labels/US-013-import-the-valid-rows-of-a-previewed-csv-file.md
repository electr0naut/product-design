---
id: US-013
title: Import the valid rows of a previewed CSV file
epic: E02
traces_to: [BR-018, NFR-005]
depends_on: [US-012]
components: [Web Client, API Application, Catalogue Module, Audit Module, PostgreSQL Database, POST /api/tools/imports, ImportBatch, Tool, ToolSafetyVersion, AuditEvent, IdempotencyKey]
creates: [POST /api/tools/imports, ImportBatch]
priority: Should
estimate: M
status: Draft
---

# US-013: Import the valid rows of a previewed CSV file

**As a** volunteer, **I want** to import the valid rows of a previewed CSV file, **so that** I can set up the catalogue without typing every tool.

## Acceptance Criteria
- [ ] Given a preview with valid rows, when the volunteer confirms the import, then one tool with a new unique label code is created for each valid row, and invalid rows are skipped and listed with their reasons.
- [ ] Given rows with complete safety text, when they are imported, then each tool gets a current safety version. Rows without safety text create tools that are not lendable.
- [ ] Given a completed import, when logs are checked, then the import and the tools it created are attributable to the volunteer, with a timestamp.
- [ ] Given a file that was already imported, when it is submitted again, then no tools are created and the volunteer is told it was already imported.
- [ ] Given a retried request or two simultaneous imports of the same file, when they are processed, then its tools are created only once.
- [ ] Given a row that fails the server's revalidation or a save error, when the import runs, then invalid rows are not created. A save error leaves no partial import and no success message.

## Technical Notes
- Components: Catalogue Module, Audit Module, Web Client and API Application.
- Endpoint: `POST /api/tools/imports` (volunteer, CSRF, `Idempotency-Key`).
- Entities: `ImportBatch` (unique `file_hash`), `Tool`, `ToolSafetyVersion`, `AuditEvent` and `IdempotencyKey`.
- The client sends the previewed rows and file hash again. The server revalidates them before creating the `ImportBatch`.
- Assumption: the batch, tools, safety versions and audit events commit in one transaction.
- The request body is a generic `Object` in the design, so its contract must be detailed before this story is built.

## Tasks
- [ ] Add the `ImportBatch` migration to the PostgreSQL Database.
- [ ] Define the typed request and result contract for `POST /api/tools/imports`.
- [ ] Add transactional import to the Catalogue Module, with revalidation, reuse of tool creation and `AuditEvent` records.
- [ ] Add `POST /api/tools/imports` in the API Application with authorisation and `IdempotencyKey` handling.
- [ ] Add confirmation and result screens to the Web Client, including the new tools for label printing.
- [ ] Add tests for repeated and concurrent imports, rollback, revalidation, roles and attribution.

## Open Questions
- This is Should work and is not funded.
- Because the client resends the rows and the hash, the server cannot prove they came from the original file. A file hash also misses an edited or re-saved copy that repeats earlier rows. Assumption: the server computes a hash of the normalised rows. Whether row-level duplicate detection against existing tools is also needed to meet "must not silently create duplicates" needs a decision.
- After fixing skipped rows, a volunteer may upload a corrected file that still includes imported rows. Assumption: they are told to upload only the corrected rows until row-level duplicate handling is decided.
- What `ImportBatch.rows` keeps and for how long is not settled. Assumption: it holds the submitted catalogue rows only. The file must contain no personal data.
- Assumption: label printing uses US-008. This story only provides the list of new tools.
