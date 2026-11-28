---
id: US-014
title: Add a tool photo that is resized and stripped of location data
epic: E02
traces_to: [BR-019, NFR-004, NFR-006]
depends_on: [US-007]
components: [Web Client, API Application, Media Module, Catalogue Module, Object Store, Tool, PUT /api/tools/{id}/photo, GET /api/tools/{id}/photo]
creates: [Media Module, Object Store, PUT /api/tools/{id}/photo, GET /api/tools/{id}/photo]
priority: Should
estimate: L
status: Draft
---

# US-014: Add a tool photo that is resized and stripped of location data

**As a** volunteer, **I want** to add a tool photo that is resized and stripped of location data, **so that** people can recognise the tool without exposing a location.

## Acceptance Criteria
- [ ] Given a tool without a photo, when a volunteer uploads a supported image, then only a resized, re-encoded copy without metadata, including location data, is stored. The original is not kept.
- [ ] Given the upload screen, when the volunteer chooses a photo, then it tells them to keep people and home interiors out. A tool can still be saved and lent without a photo.
- [ ] Given a stored photo, when a signed-in user views the tool, then the photo is served only through the authorised API. Direct or signed-out access to storage is refused.
- [ ] Given the stored photo and its transfer, when the configuration is checked, then it is in a private bucket, encrypted at rest and sent over TLS.
- [ ] Given an unsupported, corrupt or oversized file, or one over the pixel limit, when it is uploaded, then it is refused with a reason and nothing is stored.
- [ ] Given the Object Store is unavailable, when an upload or view fails, then no success is shown for the upload, the tool record is unchanged, and viewing tool details and lending still work.

## Technical Notes
- Components: Media Module, Catalogue Module, Web Client and API Application.
- Endpoints: `PUT /api/tools/{id}/photo` (volunteer, CSRF) and `GET /api/tools/{id}/photo` (signed in).
- Entity: `Tool.photo_key`.
- The Object Store is S3-compatible, with credentials limited to the installation's prefix. Use two quick retries with short timeouts, then pause calls for 1 minute after repeated failures.
- Decode only allow-listed formats. Limit upload size, pixel count and concurrent image processing.
- Responses use `Cache-Control: no-store`. Error reports and logs contain no image data.
- Thumbnails load lazily where lists show them.

## Tasks
- [ ] Add the Object Store adapter with private access, encryption, installation prefix, timeouts and failure pause, using a local test store in development.
- [ ] Create the Media Module image processing, with the format allow-list, limits, orientation handling, resizing and metadata removal.
- [ ] Add `PUT /api/tools/{id}/photo`, updating `Tool.photo_key` through the Catalogue Module only after storage succeeds.
- [ ] Add `GET /api/tools/{id}/photo` with authorisation and `no-store` headers.
- [ ] Add upload, guidance text and photo display to the Web Client tool screens.
- [ ] Add tests using images with location metadata, bad and oversized files, access refusal and storage failure.
- [ ] Verify the Object Store's privacy, encryption and TLS settings in the target environment and record the result.

## Open Questions
- This is Should work and is not funded.
- No storage provider has been chosen. Its terms, location, cost and encryption features must be verified, with an owner, an exit route, two administrators and MFA.
- Allowed formats, size and pixel limits and output dimensions are not set. Assumption: JPEG, PNG and WebP input, up to 10 MB and 40 megapixels, saved as JPEG with a 1,600 px longest edge. Whether HEIC from iOS devices is needed must be tested.
- Assumption: this is the first story to need the Object Store, so it creates it. If another story needs it earlier, move it there.
- The design requires live photos to be in encrypted backups or a protected replica with the approved deletion period. Assumption: that coverage must be added to the backup and restore work once this story is funded, before real photos are stored. US-067 is Must and should not depend on this Should story.
- Assumption: this story covers the first photo. Uploading when a photo already exists is refused until US-015 is built.
- Removing metadata does not remove people, interiors or addresses visible in the image. The product relies on the upload guidance.
- NFR-013's 2-minute target for adding a tool includes any photo. This needs timed testing, although NFR-013 is not traced to this story in the PRD.
