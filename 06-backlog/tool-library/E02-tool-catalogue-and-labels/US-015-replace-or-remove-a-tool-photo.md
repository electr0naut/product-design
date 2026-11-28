---
id: US-015
title: Replace or remove a tool photo
epic: E02
traces_to: [BR-019, NFR-005, NFR-006]
depends_on: [US-014]
components: [Web Client, API Application, Media Module, Catalogue Module, Audit Module, Job Worker, Object Store, Job, AuditEvent, Tool, PUT /api/tools/{id}/photo, DELETE /api/tools/{id}/photo]
creates: [DELETE /api/tools/{id}/photo]
priority: Should
estimate: M
status: Draft
---

# US-015: Replace or remove a tool photo

**As a** volunteer, **I want** to replace or remove a tool photo, **so that** I can correct an unsuitable or outdated image.

## Acceptance Criteria
- [ ] Given a tool with a photo, when a volunteer uploads a replacement, then it is processed under the US-014 rules and stored under a new key. Only the new photo is served, and deletion of the old object is queued.
- [ ] Given a tool with a photo, when a volunteer confirms removal, then the photo stops being served at once, deletion of the object is queued and the rest of the tool record is unchanged.
- [ ] Given an invalid replacement or a failed storage write, when the upload fails, then the current photo stays in place and no success is shown.
- [ ] Given a queued deletion fails, when the job retries, then it can safely run again. The old photo stays inaccessible, and a failure that persists is recorded for the operator.
- [ ] Given a replacement or removal, when logs are checked, then it shows who did it and when, without image content.
- [ ] Given a member or a signed-out user, when they try to replace or remove a photo, then the server refuses.

## Technical Notes
- Components: Media Module, Catalogue Module, Audit Module, Job Worker, Web Client and API Application.
- Endpoints: `PUT /api/tools/{id}/photo` for replacement and `DELETE /api/tools/{id}/photo`.
- Entities: `Tool.photo_key`, `Job` and `AuditEvent`.
- The key change, deletion job and audit event commit together. The job payload holds only IDs or object keys, with no personal data.
- Storage calls stay outside database transactions. Deleting an object that is already gone counts as success.
- The Job Worker and `Job` are assumed to exist already.

## Tasks
- [ ] Extend `PUT /api/tools/{id}/photo` in the Media Module to replace a photo, using a new key and queuing the old one for deletion.
- [ ] Add `DELETE /api/tools/{id}/photo` with authorisation, CSRF protection and an `AuditEvent`.
- [ ] Add an idempotent photo deletion job to the Job Worker, with retries and failure reporting, including cleanup of new uploads that were never linked to a tool.
- [ ] Add replace and remove actions, with confirmation, to the Web Client.
- [ ] Add tests for failed replacement, simultaneous changes, repeated deletion jobs, access to old photos and roles.

## Open Questions
- This is Should work and is not funded.
- How quickly deleted objects must be gone, including storage versions, replicas and backups, depends on the approved deletion period. It is not yet decided.
- The photo upload contract has no `version` field. Assumption: simultaneous changes are serialised on the tool row, the last completed change wins and every superseded object is queued for deletion. Whether stale changes should instead get `409 stale_version` needs a decision.
- Assumption: NFR-005 applies because removing or replacing a photo is a deletion that must be attributable, so it was added to the traces.
- Assumption: US-014's dependencies, through US-007 and the E01 foundation, include the Job Worker and `Job`. If they don't, add a dependency on the story that creates them.
- Persistent deletion failures need an alert. Assumption: the monitoring story's failed-job alerts cover this job.
