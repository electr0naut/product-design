---
id: US-046
title: Export the catalogue, loan data and photos
epic: E07
traces_to: [BR-027, BR-023, NFR-002]
depends_on: [US-002, US-003, US-007, US-008, US-010, US-014, US-017, US-025, US-028, US-043]
components: [RecordsDataControl, ApiService, IdentityAccess, JobRunner, ObjectStore, WebClient, Localisation, PrimaryDatabase, POST /exports, "GET /exports/{id}", "GET /exports/{id}/download", "GET /operations/{key}", LendingPoint, TextVersion, TextTranslation, Tool, Label, Member, Reservation, Loan, LoanRenewal, ConditionRecord, ExportJob, Job, IdempotencyRecord, AuditEvent]
creates: []
priority: Must
estimate: L
status: Draft
---

# US-046: Export the catalogue, loan data and photos

**As a** coordinator, **I want** to export the catalogue, loan data and photos, **so that** the association can take its data elsewhere.

## Acceptance Criteria
- [ ] Given a coordinator who has passed MFA, when they start an installation export, then they receive an archive of documented CSV or JSON files with the catalogue (including retired tools and safety text versions), loan data with renewals and condition records, and the stored tool photos.
- [ ] Given the archive, when it is checked against its documentation and manifest, then row counts and file hashes match, references link records and photos without the application, and credentials and secrets are absent.
- [ ] Given a text value that a spreadsheet could run as a formula, when it is written to CSV, then it is neutralised.
- [ ] Given a missing or unreadable photo, or any other collection or storage failure, when the job ends, then the export is marked failed and cannot be downloaded as complete. A tool with no photo does not cause failure.
- [ ] Given a completed export, when it is downloaded, then only a coordinator can get it, it is served encrypted at rest through the API, the export and download are audited and it expires after 24 hours.
- [ ] Given a volunteer, member or vendor support session, when it requests, checks or downloads an installation export, then access is refused.

## Technical Notes
- Reuse the US-043 pipeline: `POST /api/v1/exports` with `scope: installation`, then status and download.
- `ExportJob`, manifest, encryption, formula neutralisation, expiry and cleanup are unchanged.
- Read data in a consistent snapshot and copy the referenced photos afterwards, checking every reference. If a photo changes during the export, fail it so it can be run again.
- Stream large archives and limit worker concurrency. Avoid lending hours where practical.
- Document the file layout and fields so another system can read them.

## Tasks
- [ ] Add the `installation` scope to `POST /exports` in `ApiService` and `RecordsDataControl`, with policy, `IdempotencyRecord` and `AuditEvent`.
- [ ] Add catalogue and loan data collectors in `RecordsDataControl` using a consistent `PrimaryDatabase` snapshot.
- [ ] Add photo collection from `ObjectStore` to the `JobRunner` export handler, with reference and hash checks.
- [ ] Write the export format documentation and manifest contents for `RecordsDataControl`.
- [ ] Add the installation export control, status and download to `WebClient`, with `Localisation` keys.
- [ ] Add completeness, missing-photo, CSV safety, expiry and role tests for `RecordsDataControl` and `ApiService`, plus a run with 500 tools and 10,000 loans.

## Open Questions
- Which member data "loan data" includes is not settled. Assumption: include opaque member IDs plus the name and membership reference of members referenced by loans or reservations, with no contact details. The controller must confirm.
- Assumption: reservations are part of loan data. Acknowledgements, signed documents, safety reports, blocks, warnings, follow-ups, disputes, corrections, members without loans or reservations, and audit events are excluded until the controller and exit terms require them. Confirm before Gate C, because a customer may need these to leave.
- How restricted or blocked members appear is not settled. Assumption: their records are included only as the controller decides, and this must be decided before real data.
- Whether photos mean stored re-encoded images only is assumed yes, since originals are discarded. Because US-010 is Should and creates photos and `ObjectStore`, see the note in US-043 if it is cut.
- Importing this export into this or another system is not in scope.
