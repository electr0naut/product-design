---
id: US-010
title: Add an optional tool photo without location data
epic: E02
traces_to: [BR-001, NFR-004, NFR-010]
depends_on: [US-002, US-003, US-007, US-008]
components: [Catalogue, ObjectStore, JobRunner, ApiService, IdentityAccess, WebClient, Localisation, GET /tools/{id}, GET /tools/{id}/photo, PUT /tools/{id}/photo, DELETE /tools/{id}/photo, Tool, Job, AuditEvent]
creates: [ObjectStore, GET /tools/{id}/photo, PUT /tools/{id}/photo, DELETE /tools/{id}/photo]
priority: Should
estimate: L
status: Draft
---

# US-010: Add an optional tool photo without location data

**As a** volunteer, **I want** to add an optional tool photo with location data removed, **so that** people can recognise the tool without exposing private information.

## Acceptance Criteria
- [ ] Given a saved tool, when staff upload a valid JPEG, PNG or WebP photo containing GPS metadata, then the server stores a re-encoded image and thumbnail with that metadata removed, and discards the original.
- [ ] Given the upload screen, when staff choose a photo, then guidance tells them to keep people and home interiors out of it. Saving a tool never requires a photo.
- [ ] Given a new tool and a photo upload that fails because of the network or storage, when the volunteer saves, then the tool remains saved, the photo failure is shown, and the upload can be retried without creating another tool.
- [ ] Given a file with a disallowed type, more than 10 MB, too many pixels or content that cannot be decoded, when it is uploaded, then it is refused with a readable reason and any existing photo stays.
- [ ] Given a tool with a photo, when a signed-in user views it, then the image is streamed through the API and revalidated against the session. A request without a session is refused, and no direct storage URL is exposed.
- [ ] Given a member session, when it tries to upload or delete a photo, then the server returns 403. When staff delete a photo, then it is no longer shown or served and the change is audited.

## Technical Notes
- `ObjectStore` is a private, S3-compatible bucket or prefix for this installation only, with its own least-privilege key and storage-side encryption. Use 3 s connect and 10 s read timeouts, bounded retry and a circuit breaker.
- Upload first, then commit `Tool.photo_key` with its `AuditEvent`. No external call is made while a tool lock is held. A daily `Job` in `JobRunner` removes orphaned objects.
- Responses use `Cache-Control: private, no-cache` with an ETag. `GET /tools/{id}` exposes `has_photo`.
- The photo is uploaded separately from `POST /tools`. Limit concurrent image processing. Backup of photos is US-052.
- Photo time counts toward the NFR-004 add-tool median of under 2 minutes.

## Tasks
- [ ] Add the `ObjectStore` adapter and per-installation configuration, with a synthetic local substitute, timeouts, retry and circuit breaker.
- [ ] Add image validation, re-encoding, metadata removal and thumbnails in `Catalogue`, with tests using GPS-tagged and oversized files.
- [ ] Add `PUT`, `GET` and `DELETE /tools/{id}/photo` in `ApiService`, with role policy, authorised streaming, cache headers and `AuditEvent`.
- [ ] Add the orphan cleanup `Job` in `JobRunner`, with idempotent handling.
- [ ] Build photo capture, guidance, retry and removal in `WebClient` with `Localisation` keys and an accessible text alternative.
- [ ] Time adding a tool with a photo on a test phone and a weak connection.

## Open Questions
- Assumption: as the earliest story that needs it, this one creates `ObjectStore`. It is a Should. If it is cut, the first later story that stores files must take over creating it.
- HEIC is to be converted or refused after device testing. Assumption: refuse it with a readable message until that decision.
- The maximum pixel count and thumbnail size are not set.
- No storage provider is selected. Terms, data location and subprocessors must be checked before real data.
- Assumption: removing metadata does not detect people or home interiors in the picture. Guidance is the only control for those.
- When replaced or deleted object versions are permanently destroyed depends on the controller's retention rule. Assumption: unreferenced objects are removed by the daily cleanup.
