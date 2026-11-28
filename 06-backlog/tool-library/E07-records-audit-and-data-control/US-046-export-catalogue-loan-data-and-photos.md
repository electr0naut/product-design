---
id: US-046
title: Export catalogue, loan data and photos
epic: E07
traces_to: [BR-027, BR-023, NFR-002]
depends_on: [US-008, US-023, US-024, US-025, US-028, US-043]
components: [WebClient, ApiService, RecordsDataControl, JobRunner, ObjectStore, PrimaryDatabase, "POST /exports", "GET /exports/{id}", "GET /exports/{id}/download", ExportJob, Job, IdempotencyRecord, AuditEvent, Tool, Label, TextVersion, TextTranslation, Member, Reservation, Loan, LoanRenewal, ConditionRecord]
priority: Must
estimate: M
status: Draft
---

# US-046: Export catalogue, loan data and photos

**As a** coordinator, **I want** to export the catalogue, loan data and photos, **so that** the association can take its data elsewhere.

## Acceptance Criteria
- [ ] Given a coordinator who has passed MFA, when they start an installation export, then a job produces documented CSV or JSON files for the catalogue and loan data, the stored tool photos and a manifest, with stable IDs linking records and photos.
- [ ] Given a completed job, when it is checked against the source data, then row counts, referenced photos and file hashes match the manifest before the export is marked `ready`. Retired tools and historical loans are included.
- [ ] Given a missing or unreadable photo, or any other failure, when the job runs, then the export is marked failed and cannot be downloaded as complete.
- [ ] Given a ready export, when it is downloaded, then only an authorised coordinator can get it before it expires, it contains no credentials or secrets, spreadsheet formulas are neutralised, and the request and download are audited.
- [ ] Given a volunteer, a member or a vendor support account, even with a support grant, when they request the export, its status or its file, then access is refused.
- [ ] Given a repeated start request with the same idempotency key and payload, when it is received, then the original export is returned and no second job is created.

## Technical Notes
- `POST /exports` with `scope: installation`, reusing the `ExportJob` pipeline, encryption, authorised streaming and 24-hour expiry from US-043.
- Erased or anonymised members appear only as their remaining non-identifying facts.
- Stream rows and photos, limit worker concurrency and avoid lending hours where practical.
- `ObjectStore` photos are the re-encoded, metadata-free copies. A tool without a photo is valid.
- The operator's exit export and deletion are covered in US-047.

## Tasks
- [ ] Add the installation scope and a documented, consistent-snapshot data collector for the catalogue and loan data in `RecordsDataControl`.
- [ ] Add photo streaming and checks for referenced objects, manifest counts and hashes to the `JobRunner` export handler.
- [ ] Publish the file schema documentation inside the archive.
- [ ] Add the installation export action and status to the export screen in `WebClient`.
- [ ] Add tests for completeness, missing photos, secrets, formula neutralisation, role access, idempotency and a volume of 500 tools and 10,000 loans.

## Open Questions
- Assumption: "loan data" includes loans, renewals, condition records, reservations and the borrower's minimal member fields. The controller must confirm whether the export also includes acknowledgements and signed documents, safety reports, blocks, warnings, reminders, follow-ups, disputes, corrections, audit events, lending rules and all text versions. A wider scope may raise this estimate to L.
- Assumption: a restricted member's data stays in the customer export unless the controller decides otherwise.
- Assumption: tool photos come from US-010, a Should story, so it is not a required dependency. If it is cut, the export contains no photos. The photo criteria are tested with seeded objects.
- Assumption: no import into another product and no particular third-party format is promised.
