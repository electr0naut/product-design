---
id: US-008
title: Print label sheets with typeable codes
epic: E02
traces_to: [BR-003, NFR-004, NFR-013]
depends_on: [US-007]
components: [Web Client, API Application, Catalogue Module, Tool, GET /api/tools, POST /api/tools/labels]
creates: [POST /api/tools/labels]
priority: Must
estimate: M
status: Draft
---

# US-008: Print label sheets with typeable codes

**As a** volunteer, **I want** to print label sheets that show each typeable code, **so that** tools can be identified without a camera.

## Acceptance Criteria
- [ ] Given one or more selected tools, when the volunteer generates labels, then they get a printable PDF with one label per tool, showing that tool's code as readable text that can be typed.
- [ ] Given a failed print or a damaged or lost label, when the volunteer generates the label again, then it shows the same code and no tool record changes.
- [ ] Given identical tools recorded separately, when their labels are generated, then each label shows its own code.
- [ ] Given any generated label, when its content (including any encoded link) is inspected, then it holds no personal data, and the link identifies the tool only by its random code.
- [ ] Given an empty selection, more than 500 tools or an unknown tool ID, when generation is requested, then it is refused with an explanation and no partial sheet is returned.
- [ ] Given a member or a signed-out user, when they request labels, then the server refuses.

## Technical Notes
- Components: Catalogue Module, Web Client and API Application.
- Endpoints: `POST /api/tools/labels` (volunteer, CSRF-protected, 1–500 `tool_ids`) and `GET /api/tools` for selection.
- Entity: `Tool.label_code`, read only.
- The response is a private file with `Cache-Control: no-store`.
- Printing is manual on ordinary equipment, with no printer integration. If printing is unavailable, the code can be written by hand.
- A scanned link contains only the code and requires sign-in. The code is not an access secret.

## Tasks
- [ ] Add PDF label sheet rendering to the Catalogue Module, including the readable code and the scannable link symbol.
- [ ] Add `POST /api/tools/labels` in the API Application with authorisation, limits and `no-store` headers.
- [ ] Add tool selection, download and reprint to the Web Client.
- [ ] Add tests for label content, unchanged codes on reprint, limits and roles.
- [ ] Print a sample sheet on ordinary equipment, check that the codes can be read and typed, and adjust the Catalogue Module layout.

## Open Questions
- Label stock, label size, sheet layout and paper size are not settled. Assumption: one configurable-in-code A4 layout that can be cut or used on common adhesive sheets.
- The scannable format is not specified. Assumption: each label carries a QR code containing the installation's HTTPS link with only the tool code. This lets US-010 and US-011 use the same labels. The link format should be fixed before labels are attached to tools. The page that opens from the link is delivered by the scanning stories, so until then the typed code is the supported route.
- Whether labels show anything else, such as the tool name or lending point name, is not settled. Assumption: tool name and code only.
- Whether labels can be generated for retired tools is not settled. Assumption: they are refused.
- Whether label generation must be audit-logged is not settled. Assumption: it is not, because it changes no record.
- Label durability on tools has not been tested.
