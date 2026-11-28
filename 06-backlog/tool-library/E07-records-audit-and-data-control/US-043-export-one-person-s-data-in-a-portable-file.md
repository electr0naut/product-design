---
id: US-043
title: Export one person's data in a portable file
epic: E07
traces_to: [BR-026, BR-023, NFR-002]
depends_on: [US-005, US-007, US-026, US-041, US-042]
components: [WebClient, ApiService, RecordsDataControl, IdentityAccess, JobRunner, ObjectStore, PrimaryDatabase, "GET /data-requests", "POST /data-requests", "POST /exports", "GET /exports/{id}", "GET /exports/{id}/download", DataRequest, ExportJob, Job, IdempotencyRecord, AuditEvent, Member, Account, PrivacyNoticeRecord, Reservation, Loan, LoanRenewal, ConditionRecord, Acknowledgement, Dispute, Correction]
priority: Must
estimate: XL
status: Draft
---

# US-043: Export one person's data in a portable file

**As a** coordinator, **I want** to produce one person's data in a portable file, **so that** I can answer access and portability requests.

## Acceptance Criteria
- [ ] Given an access or portability request, when the coordinator opens it and records the identity check method and controller decision, then its status, dates and action evidence are tracked and audited.
- [ ] Given a decided request, when the coordinator starts a person export, then an asynchronous job produces documented CSV or JSON files, any related photos and approved signed documents, and a manifest. It is marked `ready` only after row counts, file hashes and the manifest are complete.
- [ ] Given the export contents, when they are inspected, then they contain no passwords, MFA secrets, recovery codes, session or token data or other secrets, and spreadsheet formulas are neutralised. Other people's identities are left out of structured fields.
- [ ] Given a ready export, when a coordinator who has passed MFA downloads it before it expires, then `ApiService` authorises and streams the decrypted file and records the download in the audit trail. The stored object is encrypted and has no direct storage URL.
- [ ] Given a failed or incomplete job, an expired export or a user who is not a coordinator, when a download is requested, then it is refused and no partial file is offered. A failed job is shown as failed.

## Technical Notes
- Rights requests are tracked through `/data-requests` (`open`, `record_decision`, `close`; types `access` and `portability`). `POST /exports` uses `scope: person` with `member_id` and `data_request_id`, and accepts an idempotency key.
- `JobRunner` claims the `Job` with `FOR UPDATE SKIP LOCKED`. The handler must be idempotent, stream files and limit concurrency.
- `ObjectStore` objects get application-level authenticated encryption with versioned keys. Upload first, then commit the reference. Expiry is 24 hours.
- The data covers every record linked to the person, including reminders, follow-ups, safety reports, warnings, backdated events and any other store that exists when the export runs. Entities from later stories must register with the export when they are built.
- Document, export and download endpoints can never be granted to vendor support.

## Tasks
- [ ] Add the `DataRequest` model and the open, decision and close actions on `/data-requests`, with identity check fields, state rules and audit.
- [ ] Add the `ExportJob` model, `POST /exports` and `GET /exports/{id}`, with idempotency and an idempotent `JobRunner` handler that handles failure.
- [ ] Build the person data collector and documented CSV or JSON schema, with a registry for each personal-data entity, excluded secrets and formula neutralisation.
- [ ] Add the archive and manifest builder with row counts and hashes, photos and approved signed documents.
- [ ] Add encrypted `ObjectStore` storage, authorised streaming at `GET /exports/{id}/download`, 24-hour expiry and orphan cleanup.
- [ ] Build the coordinator data request and export screens in `WebClient`.
- [ ] Add tests for completeness, secret exclusion, other-person leakage, role access, partial failure and expiry.

## Open Questions
- Assumption: this is more than 3 days of work. Split it into (a) data request tracking, (b) the shared export job, encrypted storage and download pipeline and (c) the person data collector and its screens. (b) is reused by US-046.
- Assumption: technical design and privacy review accept the in-app route in the design (`/data-requests` plus `/exports`). The PRD also allows a controlled operator procedure, which would change this story's deliverable to the procedure and its evidence.
- Assumption: free text, photos and documents that may name another person need coordinator review before release. The design does not provide a way to redact or approve an export between generation and download.
- Assumption: access and portability use the same file. The controller and a privacy adviser must confirm which data each needs, including audit entries, reminder logs and support records, and how data held outside the application is added.
- Assumption: the identity check method is a short description. No ID numbers or copies are stored. The check for assisted members must be agreed.
- Assumption: signed documents (US-027) and tool photos (US-010) are Should stories, so they are not required dependencies. The collector includes them if they have been delivered. Which photos count as a person's data is not settled.
