---
id: US-013
title: Scan a label during check-out or check-in
epic: E02
traces_to: [BR-004, BR-003, NFR-005]
depends_on: [US-007, US-011, US-012, US-023, US-024, US-025]
components: [WebClient, Localisation, Catalogue, GET /labels/{code}, Label]
creates: []
priority: Should
estimate: M
status: Draft
---

# US-013: Scan a label during check-out or check-in

**As a** volunteer, **I want** to scan a label during check-out or check-in, **so that** I can select the tool without typing.

## Acceptance Criteria
- [ ] Given a signed-in volunteer in a reserved check-out, walk-in check-out or check-in, with camera permission, when they scan an assigned label, then its tool is selected in the current transaction and the data already entered is kept. Nothing is saved until the normal confirmation.
- [ ] Given denied camera permission, no usable camera, a scanner loading failure or a code that cannot be read, when the volunteer tries to scan, then typed-code entry and search are available straight away with the transaction intact.
- [ ] Given an unknown, unassigned or replaced label, or a QR code that is not a tool label, when it is scanned, then no tool is selected, a readable reason is shown, and any link in the code is not opened.
- [ ] Given a scanned tool that is blocked, retired or otherwise not allowed in this action, when it is selected, then the same rules and refusal reasons apply as for typed entry. A return can still be recorded.
- [ ] Given active scanning, when images are processed, then decoding happens on the device and no image is uploaded or stored. The camera stops after a result, cancellation or leaving the screen.
- [ ] Given real printed labels on the pilot's Android and iOS phones under site lighting, when the scan test is run, then success, failure and time to select a tool are recorded for each device.

## Technical Notes
- Use a bundled, licence-reviewed decoder, loaded only when scanning starts. Do not assume native browser barcode support, particularly on iOS.
- The payload is the label's `scan_id`, resolved through `GET /labels/{code}` from US-012. `Catalogue` and the lending rules on the server stay unchanged.
- Initial compressed JavaScript and CSS must stay under 200 KB, so the scanner is lazy-loaded.
- The content security policy must load no third-party scripts and must allow the camera only for the site's own origin.
- Typed entry is always shown beside scanning.

## Tasks
- [ ] Compare decoder libraries for licence, size and device support, then add the chosen one to `WebClient` as a lazy-loaded bundle.
- [ ] Build the reusable scanner view in `WebClient`, with permission handling, camera shutdown, typed fallback and `Localisation` keys.
- [ ] Connect the scanner to the reserved and walk-in check-out screens, keeping form state.
- [ ] Connect the scanner to the check-in screen, keeping form state.
- [ ] Add tests for invalid payloads and fallbacks, then run the real-label device and lighting test.

## Open Questions
- This is a Should that becomes Must if manual entry misses the speed target. The manual timing and the decision date need to be agreed. If it becomes Must, it cannot be cut.
- The PRD flow also allows scanning a label to link it while cataloguing, but this story covers only check-out and check-in. Assumption: scan-to-link is not included, and typed linking from US-008 is used.
- The camera security header belongs to `EdgeProxy`, and no story is confirmed as creating it. Assumption: the setup story sets the header, and it is verified on the deployed site during this story's device test.
- No decoder is selected, and no pass threshold is set for scan success or speed.
