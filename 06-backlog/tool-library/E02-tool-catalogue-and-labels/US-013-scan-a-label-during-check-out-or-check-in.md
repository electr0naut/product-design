---
id: US-013
title: Scan a label during check-out or check-in
epic: E02
traces_to: [BR-004, BR-003, NFR-005]
depends_on: [US-011, US-012, US-023, US-024, US-025]
components: [WebClient, Catalogue, EdgeProxy, GET /labels/{code}, Label, Tool]
priority: Should
estimate: M
status: Draft
---

# US-013: Scan a label during check-out or check-in

**As a** volunteer, **I want** to scan a label during check-out or check-in, **so that** I can select the tool without typing.

## Acceptance Criteria
- [ ] Given a reserved check-out, walk-in check-out or check-in flow and camera permission, when a volunteer scans an assigned label, then the matching tool is selected in that flow and nothing is saved until the volunteer completes the normal steps.
- [ ] Given denied permission, no camera, a decoder that fails to load or a failed scan, when the volunteer tries to scan, then they can continue with typed entry straight away, with all entered data kept.
- [ ] Given an unknown, unassigned or replaced label, or a code that is not a tool label, when it is scanned, then no tool is selected, any web link in it is not opened and the volunteer sees a clear message.
- [ ] Given a scan of a blocked, retired or otherwise unavailable tool during check-out, when the check-out is attempted, then the same server rules and refusal reasons apply as for typed selection.
- [ ] Given scanning is in use, when network traffic is inspected, then no camera image leaves the device. Only the decoded identifier is sent to the server, and the camera stops when scanning ends.
- [ ] Given real printed labels, the pilot's Android and iOS phones and the site's lighting, when scanning is tested, then results and failures are recorded and typed entry works on every tested device.

## Technical Notes
- Scanning happens inside the signed-in `WebClient`. The QR code holds only `Label.scan_id`, which is resolved with `GET /labels/{code}`. A scan grants no access.
- Use a bundled decoder, loaded only when scanning starts. Do not assume native browser barcode support, particularly on iOS.
- `EdgeProxy` security headers allow the camera only for the site's own origin. The Content Security Policy allows no third-party scripts.
- Reuse the US-012 tool selector so typed entry is always beside scanning.
- Per the PRD, this story becomes Must if manual entry misses the speed target.

## Tasks
- [ ] Choose a decoder for `WebClient` through a licence review and tests on the pilot devices.
- [ ] Add a lazy-loaded scanner to `WebClient` with permission handling, camera shutdown and typed fallback.
- [ ] Connect the scanner to the reserved check-out, walk-in and check-in tool selectors in `WebClient` using `GET /labels/{code}`.
- [ ] Set and test the camera permission and Content Security Policy headers in `EdgeProxy`.
- [ ] Add `WebClient` tests for invalid codes, denied permission, decoder failure and preserved form data.
- [ ] Test printed `Label` scanning on site phones and lighting, and record the results with handover timings.

## Open Questions
- No decoder library has been selected or licence-reviewed.
- Pilot devices, minimum browser versions and acceptable scan success rate or time are not defined. Assumption: the Product Owner judges the recorded results.
- The timing of the decision on whether the speed target makes this story Must is not defined. Assumption: it is decided from Discovery prototype timings at Gate A.
- If this story is deferred, labels still need their typed code, so US-011 and US-012 are unaffected.
