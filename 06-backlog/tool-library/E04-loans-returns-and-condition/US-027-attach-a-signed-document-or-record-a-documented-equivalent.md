---
id: US-027
title: Attach a signed document or record a documented equivalent
epic: E04
traces_to: [BR-022, NFR-002, NFR-010]
depends_on: [US-002, US-003, US-007, US-010, US-026]
components: [Lending, ObjectStore, JobRunner, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, OpsToolkit, "PUT /acknowledgements/{id}/document", "GET /acknowledgements/{id}/document", Acknowledgement, Job, AuditEvent]
creates: ["PUT /acknowledgements/{id}/document", "GET /acknowledgements/{id}/document"]
priority: Should
estimate: L
status: Draft
---

# US-027: Attach a signed document or record a documented equivalent

**As a** coordinator, **I want** to attach a signed document or record a documented equivalent, **so that** we can meet any signature requirement from counsel, an insurer or the customer.

## Acceptance Criteria
- [ ] Given an existing acknowledgement, when a coordinator uploads a PDF or image, then it is encrypted by the application before storage, linked to that record only after the upload succeeds, and audited. The coordinator can later download it as an attachment.
- [ ] Given an acknowledgement that needs no file, when a coordinator records a documented equivalent, then the note is saved on that record with an audit event, and the record shows that it has an equivalent rather than a signed document.
- [ ] Given an unsupported or oversized file, or a failed encryption, upload or save, when attaching is attempted, then it is refused or reported as not saved. The acknowledgement is unchanged, no partial file is shown as attached, and any orphaned object is removed by the cleanup job.
- [ ] Given a member, volunteer or vendor support session (even with a support grant), a signed-out request or another installation's credentials, when the document is requested or changed, then access is refused. Browsers never receive a direct storage URL.
- [ ] Given stored documents and their requests, when storage, logs and audit events are inspected, then the object is unreadable without the application key. Logs and audit detail hold no document content, file names, notes or personal data.

## Technical Notes
- Endpoints: `PUT` (multipart) and `GET /api/v1/acknowledgements/{id}/document`, for coordinators with multi-factor authentication. Responses use `Cache-Control: no-store`.
- Uses `Acknowledgement.document_key` and `equivalent_note`, and the private `ObjectStore` from US-010.
- Application-level authenticated encryption uses versioned keys held as managed secrets. `OpsToolkit` provisions them, with recovery access for a second authorised person.
- Upload first, then commit the reference with its `AuditEvent`. Reuse the daily orphan cleanup `Job` from US-010, extended to cover documents.
- Downloads are streamed through `ApiService` after authorisation. They are never available through a support grant.

## Tasks
- [ ] Add versioned encryption of signed documents in `Lending` and `ObjectStore`, with key provisioning and a rotation procedure in `OpsToolkit`.
- [ ] Add `PUT /acknowledgements/{id}/document` in `ApiService` with type and size checks, upload-then-commit and `AuditEvent`.
- [ ] Add `GET /acknowledgements/{id}/document` with the coordinator-only `IdentityAccess` policy, authorised streaming, safe headers and access auditing.
- [ ] Add recording of `equivalent_note` in `Lending` and `ApiService`, using the API shape agreed for the design gap below.
- [ ] Extend the orphan cleanup `Job` in `JobRunner` to signed documents.
- [ ] Build the coordinator attach, equivalent and download screen in `WebClient`, with guidance on unnecessary personal data and `Localisation` keys.
- [ ] Add tests for `ObjectStore` access and installation separation, encryption, failed uploads and the role matrix.

## Open Questions
- Design gap: `Acknowledgement.equivalent_note` exists, but no endpoint or schema accepts it. Assumption: `PUT /acknowledgements/{id}/document` will accept a note as an alternative to a file. The Engineering Lead must approve and update the API specification first.
- Counsel, the insurer or the customer must say whether a signature is required, what counts as an equivalent and which fields a signed document may contain. If one is required, this story cannot be cut. Whether it must then exist before check-out is not settled. Assumption: it does not block check-out.
- Finding the acknowledgement to attach to has no listed endpoint. Assumption: the screen is reached straight after recording it. How a coordinator finds older ones needs a design decision, possibly through history in US-039.
- The maximum file size and allowed image types for documents are not set. Assumption: the photo limits apply (JPEG, PNG or WebP, 10 MB), plus PDF.
- Malware scanning must be decided at Gate A.
- Whether a document or note can be replaced or removed is not settled. Assumption: neither is allowed here once saved.
- Whether each download must be audited is not settled. Assumption: it is.
- US-010, a Should, creates `ObjectStore`. If it is cut, this story or an earlier one that stores files must take over creating it and the orphan cleanup job, and the estimate must be revisited.
- Retention, erasure and inclusion in person exports follow the controller's decisions and belong to the E07 stories. Real documents must not be stored before Gate B.
