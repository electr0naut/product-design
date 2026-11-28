---
id: US-010
title: Add an optional tool photo without location data
epic: E02
traces_to: [BR-001, NFR-004, NFR-010]
depends_on: [US-008]
components: [Catalogue, ObjectStore, WebClient, ApiService, JobRunner, GET /tools/{id}/photo, PUT /tools/{id}/photo, DELETE /tools/{id}/photo, Tool, Job]
priority: Should
estimate: M
status: Draft
---

# US-010: Add an optional tool photo without location data

**As a** volunteer, **I want** to add an optional tool photo with location data removed, **so that** people can recognise the tool without exposing private information.

## Acceptance Criteria
- [ ] Given a saved tool, when a volunteer or coordinator uploads a valid JPEG, PNG or WebP within the limits, then the server re-encodes it without location or other metadata, creates a thumbnail, discards the original and shows the photo on the tool.
- [ ] Given a tool being added without a photo, when the volunteer saves it, then it saves normally. Before they choose a photo, guidance tells them to keep people and home interiors out of it.
- [ ] Given a file that is an unsupported type, over 10 MB, over the pixel limit or not decodable, when it is uploaded, then it is refused with a readable reason, nothing is stored on the tool and any existing photo remains.
- [ ] Given `ObjectStore` is unavailable or the upload fails, when a volunteer adds a photo, then the tool stays saved, the screen says the photo was not saved and the volunteer can retry or carry on.
- [ ] Given a tool with a photo, when a volunteer replaces or removes it, then the tool shows only the new photo or none. Members cannot do either.
- [ ] Given a request for a photo without a valid session, when it is made, then no image is returned and no direct storage URL is exposed.

## Technical Notes
- `Tool.photo_key` references a private object. `ApiService` authorises and streams every download.
- Upload the object first, then commit the reference. A daily `JobRunner` job removes orphans.
- Thumbnails use `Cache-Control: private, no-cache` with an ETag.
- Follow the design's resilience policy: 3 s connect and 10 s read timeouts, bounded retry and a circuit breaker.
- Encrypted object storage and verified TLS are required. `ObjectStore` credentials are per installation.
- The photo is uploaded separately after the tool is saved, so it cannot block saving.

## Tasks
- [ ] Add the `ObjectStore` adapter for private photo storage with timeouts, bounded retry and the circuit breaker.
- [ ] Add image validation and processing in `Catalogue`: type allow-list, size and pixel limits, re-encoding, metadata removal and thumbnail.
- [ ] Add `PUT`, `GET` and `DELETE /tools/{id}/photo` with role checks, authorised streaming, caching headers and `Tool.photo_key` updates.
- [ ] Add the orphan cleanup job for `ObjectStore` in `JobRunner` using `Job`.
- [ ] Add the optional photo control, privacy guidance and failure states to the `WebClient` tool screens.
- [ ] Add tests using images with location metadata, invalid files, storage failures and unauthorised requests, and time adding a tool with a photo on pilot phones.

## Open Questions
- The pixel-count limit is not set. Assumption: it is a configuration value chosen during implementation.
- HEIC handling (convert or refuse) depends on device testing. Assumption: refuse with a clear message until then.
- The technical design does not say whether the full image is resized, or what the thumbnail dimensions are.
- Assumption: removed and replaced photo objects are deleted by cleanup. Retention in backups and object versions needs the controller's approved rule.
- The `JobRunner` and `Job` foundation is not assigned to a particular story. Assumption: it exists first; otherwise add it as a dependency and re-estimate.
