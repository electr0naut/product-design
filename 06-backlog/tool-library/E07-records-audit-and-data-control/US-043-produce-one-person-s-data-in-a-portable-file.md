---
id: US-043
title: Produce one person's data in a portable file
epic: E07
traces_to: [BR-026, BR-023, NFR-002]
depends_on: [US-002, US-003, US-005, US-007, US-010, US-019, US-022, US-025, US-026, US-028, US-033, US-037, US-040, US-041]
components: [RecordsDataControl, ApiService, IdentityAccess, JobRunner, ObjectStore, WebClient, Localisation, PrimaryDatabase, GET /data-requests, POST /data-requests, POST /exports, "GET /exports/{id}", "GET /exports/{id}/download", "GET /operations/{key}", Member, Account, PrivacyNoticeRecord, Reservation, ReservationIssue, Loan, LoanRenewal, ConditionRecord, Acknowledgement, SafetyReport, WarningTarget, WarningRecord, Reminder, ProviderEvent, FollowUp, Dispute, Correction, DataRequest, ExportJob, Job, IdempotencyRecord, AuditEvent]
creates: [GET /data-requests, POST /data-requests, POST /exports, "GET /exports/{id}", "GET /exports/{id}/download", DataRequest, ExportJob]
priority: Must
estimate: XL
status: Draft
---

# US-043: Produce one person's data in a portable file

**As a** coordinator, **I want** to produce one person's data in a portable file, **so that** I can answer access and portability requests.

## Acceptance Criteria
- [ ] Given an access or portability request, when a coordinator opens it, records the identity check method and the controller's decision, and later closes it, then each step, status, date and actor is kept as evidence and audited.
- [ ] Given a decided request, when the coordinator starts a person export, then a job builds an archive of documented CSV or JSON files covering that member's records in scope. It excludes credentials, secrets, session and token data, and neutralises spreadsheet formulas.
- [ ] Given records that involve other people, when the export is built, then their identities are left out of structured fields. The app prompts the coordinator to review free text before handing the file over.
- [ ] Given a completed archive, when its row counts, file hashes and manifest are verified, then it is marked ready. It is stored encrypted, only a coordinator can download it through the API, each download is audited and it expires after 24 hours.
- [ ] Given a collection, encryption, storage or verification failure, when the job ends, then the export is marked failed and nothing can be downloaded as complete.
- [ ] Given an expired export, a non-coordinator or a vendor support grant, when status or download is requested, then no file is served. A repeated start with the same idempotency key creates no second export.

## Technical Notes
- Endpoints: `GET` and `POST /api/v1/data-requests`, `POST /api/v1/exports` (`scope: person`, 202), `GET /api/v1/exports/{id}` and `GET /api/v1/exports/{id}/download`.
- This story supports the `open`, `record_decision` and `close` actions. US-044 and US-045 add the others.
- `JobRunner` builds the archive. Delivery is at-least-once, so the handler must be idempotent. `Job` payloads hold references only.
- Apply application-level authenticated encryption with versioned keys before upload to `ObjectStore`. Browsers get no storage URLs. A job removes expired and orphaned objects.
- Limit worker concurrency and stream files. Log failures without personal data. Alerting on export failure is left to US-054.

## Tasks
- [ ] Add the `DataRequest` and `ExportJob` migrations in `PrimaryDatabase`.
- [ ] Add `GET` and `POST /data-requests` in `ApiService` and `RecordsDataControl` for open, decision and close, with `AuditEvent`.
- [ ] Add the person data collector in `RecordsDataControl`, with a documented field inventory, exclusions and handling of other people's data.
- [ ] Add the archive builder as a `JobRunner` handler, with CSV or JSON files, formula neutralisation, row counts, hashes and manifest.
- [ ] Add encrypted upload, expiry and orphan cleanup using `ObjectStore`, `ExportJob` and `JobRunner`.
- [ ] Add `POST /exports`, export status and download in `ApiService`, with `IdempotencyRecord`, coordinator-only policy and `AuditEvent`.
- [ ] Build the data request and export screens in `WebClient`, including failed and expired states, free-text review guidance and `Localisation` keys.
- [ ] Add completeness, other-person leakage, encryption, failure, expiry, retry and access tests for `RecordsDataControl` and `ApiService`.

## Open Questions
- This is XL. Proposed split: (1) data request tracking; (2) the reusable secure export pipeline and download; (3) person data collection and completeness. US-044 and US-046 depend on parts of this, so add the new IDs to the PRD story map first.
- The PRD and design allow rights actions to be assisted or operator procedures, but the design keeps request tracking in `/data-requests` and person export in `/exports`. This story assumes both are built. Privacy review must confirm this.
- Assumption: as the earliest stories that need them, this one creates `DataRequest`, `ExportJob` and their endpoints.
- `ObjectStore` is created by US-010, which is Should, so this Must story depends on a lower priority one. If US-010 is cut, move creation of `ObjectStore` here and update its dependants.
- Which data is in scope for access compared with portability needs controller and legal review. This includes audit events, safety reports about others, staff actions by a person who also volunteers, and notes written by others. Assumption: both types use one file, and the coordinator records the review.
- Signed documents go in person exports where the controller decides. US-027 is Should, so it is not a prerequisite. Assumption: if US-027 is built, it must be finished with an added task to include and test documents here.
- Stories that later add personal data, such as backdated entries, pilot evidence, support logs or support grants, must extend this collector and its tests.
- How the file reaches the requester is not settled. Assumption: the coordinator hands it over outside the system after checking identity. Request deadlines are not settled and none is enforced.
