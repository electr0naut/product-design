---
id: US-012
title: Preview a CSV inventory file with row-level errors
epic: E02
traces_to: [BR-018]
depends_on: [US-007]
components: [Web Client, API Application, Catalogue Module, POST /api/tools/imports/preview, Tool]
creates: [POST /api/tools/imports/preview]
priority: Should
estimate: M
status: Draft
---

# US-012: Preview a CSV inventory file with row-level errors

**As a** volunteer, **I want** to preview a CSV inventory file with row-level errors, **so that** I can fix problems before anything is saved.

## Acceptance Criteria
- [ ] Given a CSV file in the documented format, when the volunteer previews it, then every row is shown as valid or invalid, with totals for each.
- [ ] Given invalid rows, such as a missing required field, an over-long value or safety text in only one language, when the preview runs, then each is reported by row number and reason.
- [ ] Given any preview, successful or not, when it finishes, then no tool, safety version, label code, import record or uploaded file has been saved.
- [ ] Given a file that is not readable CSV, has missing or unknown columns, or exceeds the size or row limit, when it is uploaded, then the whole file is refused with a clear reason.
- [ ] Given a member or a signed-out user, when they request a preview, then the server refuses.

## Technical Notes
- Components: Catalogue Module, Web Client and API Application.
- Endpoint: `POST /api/tools/imports/preview` (volunteer, multipart upload, CSRF-protected).
- Entity: `Tool` field rules. Preview must apply the same validation as creating a tool in US-007, including the safety text rules.
- The preview returns the parsed rows and the file hash, which the import call sends back.
- Cell content is treated as data and escaped on display.
- The OpenAPI response is generic, so the preview contract must be detailed before this story is built.

## Tasks
- [ ] Define the CSV columns and the preview response contract for `POST /api/tools/imports/preview`.
- [ ] Add CSV parsing and row validation to the Catalogue Module, reusing the tool validation rules.
- [ ] Add `POST /api/tools/imports/preview` in the API Application with authorisation and upload limits.
- [ ] Build the Web Client upload and preview screen with row errors and a format example.
- [ ] Add tests for invalid rows, malformed files, limits, roles and the guarantee that nothing is saved.

## Open Questions
- This is Should work and is not funded. The PRD promotes US-012 and US-013 to Must if discovery shows manual setup would block the pilot.
- The CSV columns, encoding, delimiter and header language are not settled. Assumptions:
  - UTF-8 with a header row.
  - Comma or semicolon as the delimiter.
  - Name, category and description are required.
  - Safety fields are optional, but must be complete if any are given.
- File size and row limits are not set. Assumption: up to 500 rows, matching the proposed test target of 500 tools, and 2 MB.
- What counts as a duplicate row, within the file or against existing tools, is not settled. Identical tools are valid separate records. Assumption: matching rows are warned about but remain valid.
- Assumption: label codes in the file are not accepted, because the product assigns codes.
