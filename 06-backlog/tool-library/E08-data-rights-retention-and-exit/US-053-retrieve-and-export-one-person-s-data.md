---
id: US-053
title: Retrieve and export one person's data
epic: E08
traces_to: [BR-013, NFR-005, NFR-006]
depends_on: [US-001, US-003, US-005, US-020, US-022, US-028, US-029, US-030, US-031, US-034, US-035, US-041, US-044]
components: [Privacy Operations Module, Privacy API, /api/data-requests, "/api/members/{id}/export", "/api/export-files/{id}", DataRequest, Object Store, Member, UserAccount, Reservation, ReservationFlag, WarningRecord, Loan, ConditionRecord, Acknowledgement, SafetyReport, ReminderDelivery, CorrectionOrDispute, AuditEvent, Job, Job Worker, IdempotencyKey, Web Client]
creates: [Privacy Operations Module, Privacy API, /api/data-requests, "/api/members/{id}/export", "/api/export-files/{id}", DataRequest, Object Store]
priority: Must
estimate: XL
status: Draft
---

# US-053: Retrieve and export one person's data

**As a** lending-point administrator, **I want** to retrieve and export one person's data, **so that** I can answer an access or export request.

## Acceptance Criteria
- [ ] Given I have an MFA-verified administrator session and have verified the requester's identity outside the product, when I record an access or export request with its decision and reason, then a DataRequest is saved and an attributable, timestamped AuditEvent is written.
- [ ] Given an approved request for a member, when the export job finishes, then I can retrieve that person's stored data from every record type listed under Technical Notes, including a person who has no sign-in account.
- [ ] Given a record about this person also identifies someone else, such as the volunteer who recorded a handover, when the export is generated, then it contains no other person's personal data. It also contains no password hashes, token hashes, MFA secrets or recovery codes.
- [ ] Given a request is refused or identity is not recorded as verified, when an export is attempted, then no export file is created. A user without an MFA-verified administrator session is also refused.
- [ ] Given an export file has passed its expiry, when anyone requests it, then the API refuses the download, even if the stored object has not yet been deleted.
- [ ] Given generation or storage fails, when I check the request, then it is not shown as completed, no partial file can be downloaded and a retry with the same idempotency key creates no duplicate request or export.

## Technical Notes
- `GET, POST /api/data-requests`, `POST /api/members/{id}/export` and `GET /api/export-files/{id}` require an administrator with MFA. State changes need CSRF protection, and record-creating requests need `Idempotency-Key`.
- Record types: Member, linked UserAccount, Reservation, ReservationFlag, WarningRecord, Loan, ConditionRecord, Acknowledgement, SafetyReport, ReminderDelivery, CorrectionOrDispute, DataRequest and relevant AuditEvent entries.
- The Job Worker generates the file. A Job row and an expiring Object Store key track it. Job payloads hold IDs only.
- The Object Store is private, uses TLS and encryption at rest, and is limited to the installation's prefix. Exports fail closed. Files are served through the API with `Cache-Control: no-store`.
- Spreadsheet formulas are neutralised in any CSV output. Logs contain no names, email addresses or export contents.
- Request generation, completion and download are audited.

## Tasks
- [ ] Add the DataRequest migration, the Privacy Operations Module skeleton and the Privacy API `GET, POST /api/data-requests`, with Adm+MFA authorisation, idempotency and AuditEvent entries.
- [ ] Set up the Object Store adapter: private installation prefix, encryption, short retries and fail-closed behaviour.
- [ ] Build the per-person data collector in the Privacy Operations Module, with an explicit field allow-list for each record type and redaction of other people's data, including relevant free text.
- [ ] Add the Job Worker export job and `POST /api/members/{id}/export`, with safe retries and failure state.
- [ ] Add `GET /api/export-files/{id}` with expiry enforcement and download auditing, plus a Job Worker task that deletes expired objects.
- [ ] Add Web Client screens to record a request, view its state and download the file.
- [ ] Add tests for role refusal, third-party data exclusion, secret exclusion, expiry, retry and coverage of each record type.

## Open Questions
- This is too big for 1-3 days. Suggested split: (a) request recording, API and audit; (b) Object Store, export job, download and expiry; (c) data collector, redaction and administrator screens.
- Assumption: this is the earliest Must story that needs the Object Store, so it creates it. US-014 has an earlier ID and also needs it, but is Should and unfunded. If E02 gives creation to US-014, reconcile the backlog so that only one story creates it and no Must story depends on a Should story.
- Assumption: the Job Worker, Job, AuditEvent and IdempotencyKey exist from the foundation work, represented here by US-001. Confirm which story creates each.
- Assumption: the export is a ZIP of JSON or CSV files, and the same file answers both access and export requests. The PRD and design set no format, or any difference in content between the two.
- Export expiry of 24 hours is a design proposal that the controller must decide. The retention period for generated exports is also undecided.
- The controller must decide how to treat free text that mentions other people, which staff identities may be disclosed, and which audit or security log entries count as the person's data. It is unconfirmed whether automatic redaction is enough or a human review is needed before release.
- Assumption: signed documents (US-049, Could) and other later record types must be added to the collector by the story that introduces them.
