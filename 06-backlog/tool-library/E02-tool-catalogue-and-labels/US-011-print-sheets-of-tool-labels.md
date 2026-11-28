---
id: US-011
title: Print sheets of tool labels
epic: E02
traces_to: [BR-002, NFR-004, NFR-005]
depends_on: [US-001, US-002]
components: [Catalogue, WebClient, Localisation, ApiService, PrimaryDatabase, POST /labels, Label]
priority: Must
estimate: M
status: Draft
---

# US-011: Print sheets of tool labels

**As a** volunteer, **I want** to print sheets of labels with a scannable code and a short typed code, **so that** I can attach them while cataloguing.

## Acceptance Criteria
- [ ] Given a signed-in volunteer or coordinator, when they request between 1 and 200 labels, then that many unassigned labels are created and a printable file is returned, with a scannable code and the matching typed code on each label.
- [ ] Given a generated label, when its scannable code is decoded, then it contains only the label's random `scan_id`, with no web link, personal data or tool data.
- [ ] Given any number of batches, when labels are generated, then every scan identifier and typed code is unique. Typed codes have 8 characters and exclude `0`, `O`, `1`, `I` and `L`, and a generation collision never reuses an existing or replaced code.
- [ ] Given a count outside 1 to 200 or a signed-in member, when a batch is requested, then the request is refused and no labels are created.
- [ ] Given generation of the batch or file fails, when the volunteer sees the result, then no success is shown and no partial batch is saved.
- [ ] Given a sheet printed on the agreed label stock, when it is checked, then each typed code is readable and can be copied without a camera, each scannable code decodes in a print test on Android and iOS phones and the file loads no remote resources.

## Technical Notes
- `POST /labels` takes `LabelBatch` (`count`, optional `language`) and returns a file.
- `Label` has `scan_id`, `short_code`, `status` (`unassigned`, `assigned`, `replaced`) and `tool_id`. This story creates the table. US-008 adds the foreign key to `Tool` and handles linking.
- Any printed text comes from the `es` and `ca` message files in `Localisation`.
- The code-generation library needs a licence review.
- Printing labels in advance supports the cataloguing time target in NFR-004.

## Tasks
- [ ] Add the `Label` model and migration in `PrimaryDatabase`, with unique constraints on `scan_id` and `short_code` and a status check.
- [ ] Add random identifier and typed code generation in `Catalogue`, with collision handling and tests.
- [ ] Add printable sheet rendering in `Catalogue` using a licence-reviewed code library, `Localisation` text and no remote resources.
- [ ] Add `POST /labels` with role checks, count validation and all-or-nothing batch creation.
- [ ] Add the label printing screen to `WebClient`, with download and failure states.
- [ ] Test a printed `Label` sheet for decoding and readability on Android and iOS, and record the results.

## Open Questions
- The file format, paper size, sheet layout, label dimensions, label stock and printer are not settled. Assumption: a PDF on A4, to be confirmed with the pilot site before layout work.
- The API has no way to reprint an existing batch. Assumption: after a lost download, a new batch is generated and the unused codes stay unassigned.
- The PRD says a retry must not create a duplicate, but `POST /labels` has no idempotency key. Assumption: an extra batch of unassigned labels is acceptable. Confirm.
- Assumption: `Localisation` message files can be used here without the full US-056 delivery.
