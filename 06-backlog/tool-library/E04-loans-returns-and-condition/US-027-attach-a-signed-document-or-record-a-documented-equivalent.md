---
id: US-027
title: Attach a signed document or record a documented equivalent
epic: E04
traces_to: [BR-022, NFR-002, NFR-010]
depends_on: [US-003, US-026]
components: [WebClient, ApiService, Lending, ObjectStore, JobRunner, PrimaryDatabase, Localisation, PUT /api/v1/acknowledgements/{id}/document, GET /api/v1/acknowledgements/{id}/document, Acknowledgement, AuditEvent]
priority: Should
estimate: M
status: Draft
---

# US-027: Attach a signed document or record a documented equivalent

**As a** coordinator, **I want** to attach a signed document or record a documented equivalent, **so that** we can meet any signature requirement from counsel, an insurer or the customer.

## Acceptance Criteria
- [ ] Given an acknowledgement and a coordinator signed in with MFA, when they upload a valid PDF or image, then it is encrypted before storage, linked to that acknowledgement only after the upload succeeds, and audited. A coordinator can download it as an attachment through the API.
- [ ] Given an acknowledgement and an approved documented equivalent, when a coordinator records a note describing it, then the note is saved on that acknowledgement with an audit event that does not copy the note. No file is required.
- [ ] Given a member, volunteer, vendor support user (even with an active grant) or coordinator without completed MFA, when they try to upload or download a document or record an equivalent, then access is refused and no document content or storage URL is returned.
- [ ] Given an unsupported or oversized file, or a storage or encryption failure, when upload is attempted, then the screen shows it was not saved, no new document reference is committed and any existing reference is unchanged. An orphaned object is removed by the daily cleanup.
- [ ] Given a stored signed document, when storage, logs, error reports and audit events are inspected, then the object is private and encrypted, and logs, error reports and audit events contain none of its content, its file name or other personal data from it.

## Technical Notes
- `PUT` and `GET /api/v1/acknowledgements/{id}/document` are coordinator only. These endpoints can never be granted to vendor support.
- `ObjectStore` uses private buckets, application-level encryption with versioned keys, and per-installation credentials. `ApiService` authorises and streams every download, with `Cache-Control: no-store`.
- Fields are `Acknowledgement.document_key` and `Acknowledgement.equivalent_note`.
- Upload first, then commit the reference. `JobRunner` removes orphans daily. A storage outage must not stop core lending.
- US-043 and US-045 must cover these documents and notes in person exports (according to the controller's decision) and erasure.

## Tasks
- [ ] Add encrypted document storage and streamed retrieval in `ObjectStore`, with versioned keys and bounded retry and failure handling.
- [ ] Implement `PUT` and `GET /api/v1/acknowledgements/{id}/document` in `Lending` with MFA, type and size checks, safe attachment headers and audit events.
- [ ] Add the agreed coordinator-only way to record `equivalent_note` through `ApiService` and `Lending`, and update the API specification.
- [ ] Extend the `JobRunner` orphan cleanup to signed documents.
- [ ] Add `Lending` and `ObjectStore` tests for the role matrix, vendor grants, MFA, upload failures, encryption, installation separation and log scrubbing.
- [ ] Add the coordinator attach, download and equivalent-note screen in `WebClient`, with Spanish and Catalan `Localisation` keys.

## Open Questions
- Assumption: the technical design has an `equivalent_note` field but no API endpoint that writes it. The endpoint, request format and note length limit must be added to the design before that part is built.
- Assumption: the coordinator needs a way to find an acknowledgement's ID. No list or read endpoint is defined (see US-026).
- Assumption: it is not settled whether a document can be replaced or removed outside erasure, or whether old versions are kept.
- Assumption: counsel, the insurer or the customer have not said whether a signature is required, what counts as an equivalent, whether it blocks check-out, or who approves it. This story adds no check-out requirement. If a signature or equivalent is required, this story cannot be cut.
- Assumption: the file size limit for signed documents is not set. The 10 MB limit in the design applies to tool photos. Malware scanning is a Gate A decision.
- Assumption: privacy review must settle the fields allowed in a signed document, and the controller must set its retention period before real data (Gate B).
- Assumption: `ObjectStore` may not exist yet, because photo storage (US-010) is also a Should item and is not a dependency. If the storage and encryption foundation is missing, this story becomes XL. Deliver that foundation as separate work first.
