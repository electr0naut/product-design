---
id: US-049
title: Attach a signed document to a member or loan
epic: E07
traces_to: [BR-024, NFR-004, NFR-005]
depends_on: [US-001, US-005, US-014, US-030, US-043]
components: [Web Client, API Application, Media Module, Identity Module, Audit Module, Localisation Module, Object Store, /api/documents, SignedDocument, Member, Loan, UserAccount, AuditEvent]
creates: [/api/documents, SignedDocument]
priority: Could
estimate: XL
status: Draft
---

# US-049: Attach a signed document to a member or loan

**As a** volunteer authorised to handle documents, **I want** to attach a signed document to a member or loan, **so that** required paperwork is kept with the record.

## Acceptance Criteria
- [ ] Given I have the document permission and an allowed file, when I attach it to a member, or to a loan of that member, then it is stored privately and encrypted, linked to the record, and the upload is logged with who and when.
- [ ] Given an attached document, when a person with permission to open it does so, then it is served only through an authorised API call over TLS with `no-store` caching, and the access is logged.
- [ ] Given a person without permission to upload or open a document, when they try, including with a direct storage address or identifier, then access is refused and the attempt is logged.
- [ ] Given a file that fails the agreed type, size or safety checks, or a loan that belongs to another member, when I upload it, then it is rejected with an explanation and no document record is created.
- [ ] Given the Object Store is unavailable or the save fails, when I upload or open a document, then the request fails closed, success is not shown, and lending is not affected.
- [ ] Given a retried upload with the same idempotency key, when it is processed, then no second document is created.

## Technical Notes
- The Media Module handles signed documents and private file access through `GET` and `POST /api/documents`.
- `SignedDocument` holds `member_id`, optional `loan_id`, `object_key`, `allowed_account_ids`, `uploaded_by` and `uploaded_at`.
- Object Store buckets are private, with TLS and encryption at rest. Files are included in the encryption requirements of NFR-004.
- Every access is logged. Documents fail closed when storage is unavailable.
- The design requires file scanning and retention to be designed before this story is built.
- Changing who can open a document belongs to US-050.

## Tasks
- [ ] Write the design for allowed file types, size limits, file scanning, retention, erasure, backups, the upload contract and document download (Media Module, Object Store, /api/documents, SignedDocument).
- [ ] Add the `SignedDocument` model and migration with member and loan ownership validation (Media Module, SignedDocument, Member, Loan).
- [ ] Add encrypted private storage with the agreed file checks, fail-closed errors and cleanup after failed saves (Media Module, Object Store).
- [ ] Add upload through `/api/documents` with permission checks, idempotency and audit (API Application, Identity Module, Audit Module, /api/documents, UserAccount, AuditEvent).
- [ ] Add listing and authorised opening with restricted default access and access logging (API Application, Media Module, /api/documents, AuditEvent).
- [ ] Build the attach and open screens in both languages (Web Client, Localisation Module).
- [ ] Add tests for refusal, direct access, invalid files, storage failure and retries (Media Module, /api/documents).

## Open Questions
- Could stories are not funded or scheduled. A legal, insurer or customer requirement would promote this to Must, requiring a new estimate.
- This is bigger than 3 days. Proposed split: (a) design of file safety, retention and contracts; (b) model, encrypted storage and upload; (c) listing, restricted opening and access logs.
- Assumption: US-014, the earliest story that needs them, creates the Media Module and Object Store integration. This makes a Could story depend on a Should story. If US-014 is not built, their creation must move to this story.
- `manage_documents` is in the access schema, but the design does not say whether it controls upload, opening or both. Assumption: upload needs this permission, and a new document can be opened only by its uploader and by administrators until US-050 changes access.
- The OpenAPI baseline does not define how one document is downloaded, or how an upload is linked to a member or loan. `GET /api/documents` has only a generic response.
- Whether a loan attachment must also have a member link is settled only by the data model, where `member_id` is required.
- Retention, erasure, export treatment, and removal or replacement of a wrong document are not defined.
- Holding a signed document does not establish its legal validity and must not be presented as a waiver. Qualified review is needed.
