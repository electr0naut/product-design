---
id: US-010
title: Volunteer scans a tool label during a handover
epic: E02
traces_to: [BR-015, NFR-013, NFR-016]
depends_on: [US-008, US-026, US-029, US-030, US-031]
components: [Web Client, Edge Proxy, Catalogue Module, GET /api/tools/by-code/{code}]
creates: []
priority: Should
estimate: M
status: Draft
---

# US-010: Volunteer scans a tool label during a handover

**As a** volunteer, **I want** to scan a tool label during a handover, **so that** I can identify the tool faster than by typing its code.

## Acceptance Criteria
- [ ] Given a volunteer in a check-out or check-in with camera permission granted, when they scan a valid label, then the matching tool is shown in the current task. Nothing is checked out or in until the volunteer confirms.
- [ ] Given denied camera permission, no usable camera or a scan that fails, when the volunteer tries to scan, then typed code entry is offered at once, and data already entered in the task is kept.
- [ ] Given a code that is not a label of this installation, or matches no tool, when it is scanned, then no tool is selected, an explanation is shown and the volunteer can rescan or type. Foreign links are never opened.
- [ ] Given a label of a blocked, retired or otherwise unlendable tool, when it is scanned at check-out, then the same refusal applies as for typed entry.
- [ ] Given current Android and iOS browsers on real devices, when the volunteer scans printed labels, then identification works. Typed entry still completes the whole handover without a camera.

## Technical Notes
- Components: Web Client for camera code entry, and Catalogue Module for the code lookup.
- Endpoint: `GET /api/tools/by-code/{code}`, the same lookup as typed entry. Availability and handover rules are unchanged.
- The Edge Proxy needs a camera policy limited to the same origin.
- Scanning code is loaded only when used, so the initial compressed JavaScript and CSS stays under 200 KB.
- Camera images are processed on the device. Assumption: they are never uploaded or stored.

## Tasks
- [ ] Add a lazy-loaded scanner to the Web Client that accepts only this installation's label links and passes the code to the existing lookup.
- [ ] Set and test the same-origin camera policy in the Edge Proxy.
- [ ] Add scanning to the Web Client check-out and check-in screens.
- [ ] Add the typed-entry fallback in the Web Client for denied, unsupported and failed scans, keeping task state.
- [ ] Add tests for foreign, unknown and unlendable codes and for task state retention.
- [ ] Test the Web Client on Android and iOS devices with printed labels, and record scan times against typed entry.

## Open Questions
- This is Should work and is not funded. The PRD promotes US-010 and US-011 to Must if manual entry misses the handover time target, which needs a new estimate.
- Camera scanning is unverified. The PRD requires it to be tested during discovery.
- The scanning library and browser support have not been chosen or checked.
- Assumption: labels carry the QR link assumed in US-008.
- How long to wait before treating a scan as failed is not settled. Assumption: typed entry is always visible, so no timeout is needed to reach it.
- Assumption: the dependencies on US-029, US-030 and US-031 reflect that scanning is added to those screens. If the PRD's volunteer-only register option removes US-029, remove that dependency.
