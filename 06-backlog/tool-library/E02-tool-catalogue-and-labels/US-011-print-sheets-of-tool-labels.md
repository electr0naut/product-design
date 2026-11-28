---
id: US-011
title: Print sheets of tool labels
epic: E02
traces_to: [BR-002, NFR-004, NFR-005]
depends_on: [US-002, US-003, US-007, US-008]
components: [Catalogue, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, POST /labels, PUT /tools/{id}/label, Label, AuditEvent]
creates: [POST /labels]
priority: Must
estimate: M
status: Draft
---

# US-011: Print sheets of tool labels

**As a** volunteer, **I want** to print sheets of labels with a scannable code and a short typed code, **so that** I can attach them while cataloguing.

## Acceptance Criteria
- [ ] Given a signed-in volunteer or coordinator, when they request between 1 and 200 labels, then that many unassigned labels are created and returned as a printable file. Each shows a QR code and its short code.
- [ ] Given any generated label, when its QR code is decoded, then it contains only the label's random `scan_id`, with no web link, tool detail or personal data.
- [ ] Given generated labels, when their short codes are checked, then each is unique and 8 characters long, using an alphabet without `0`, `O`, `1`, `I` or `L`. A collision is regenerated and never reuses an existing code.
- [ ] Given a count below 1 or above 200, or a member session, when a batch is requested, then it is refused with 400 or 403 and no labels are created.
- [ ] Given a failure while the file is being produced, when the request ends, then an error is shown and no file is presented as complete.
- [ ] Given a sheet printed on the chosen label stock, when a prepared label is attached and linked to a tool by typing its code, then the code is readable and the link succeeds. QR scan results on Android and iOS under site lighting are recorded.

## Technical Notes
- `POST /labels` takes `count` and an optional `language` (`es` or `ca`). It creates `Label` rows with status `unassigned`.
- Printable output must not fetch remote resources. It must work from the supported mobile and desk browsers.
- Linking uses `PUT /tools/{id}/label` from US-008.
- The batch commits with an `AuditEvent`. The QR library needs a licence review.

## Tasks
- [ ] Add short-code and `scan_id` generation in `Catalogue`, with alphabet, uniqueness and collision tests.
- [ ] Add `POST /labels` in `ApiService` with the staff-only policy, count limits, transaction and `AuditEvent`.
- [ ] Add the printable sheet renderer in `Catalogue` using a licence-reviewed QR library and no remote resources, with a decode test for the payload.
- [ ] Add the batch request and download or print screen in `WebClient` with `es` and `ca` keys in `Localisation`.
- [ ] Run a print and attach test on the chosen stock and test phones, and record readability, scan results and attach time.

## Open Questions
- Label size, sheet layout, file format, printer and durable label stock are not settled. Assumption: one A4 PDF layout.
- `POST /labels` has no idempotency key, and the design defines no way to reprint a batch. Assumption: a retry creates new codes, and unused labels from a lost file stay unassigned.
- Decoding with the in-app scanner is US-013. Assumption: scan tests here use a separate QR reader and are repeated with the in-app scanner if US-013 is delivered.
- Attaching a prepared label counts toward the NFR-004 add-tool time. The full timing is checked in US-008.
