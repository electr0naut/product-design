---
id: US-026
title: Find a tool by search or typed code
epic: E04
traces_to: [BR-007, NFR-013, NFR-016]
depends_on: [US-007, US-066]
components: [Web Client, Catalogue Module, Localisation Module, /api/tools, /api/tools/by-code/{code}, Tool]
creates: [/api/tools/by-code/{code}]
priority: Must
estimate: M
status: Draft
---

# US-026: Find a tool by search or typed code

**As a** volunteer, **I want** to find a tool by search or typed code, **so that** I can start a handover without a camera.

## Acceptance Criteria
- [ ] Given a signed-in volunteer on the handover screen, when they type a tool's label code and submit it, then that tool opens with its name, label code, lifecycle state and any block, and no camera permission is requested.
- [ ] Given a signed-in volunteer, when they search by part of a tool's name, then matching tools are listed with their label codes so identical tools can be told apart, and the volunteer can select one.
- [ ] Given a typed code that matches no tool, when it is submitted, then a translated "not found" message appears, the input is kept, and the volunteer can correct it or search by name without restarting the handover.
- [ ] Given a blocked or retired tool, when the volunteer finds it by its code, then its state is shown in text as well as colour, and "Available" is never worded as safe, inspected or certified.
- [ ] Given a request with no signed-in session, when `/api/tools/by-code/{code}` is called, then it is refused and no tool data is returned.
- [ ] Given a current Android or iOS mobile browser in Spanish or Catalan, when the volunteer completes the search or typed-code flow, then it works without camera access and all screen text and errors appear in the selected language.

## Technical Notes
- **Catalogue Module:** owns code lookup and search.
- **`/api/tools`:** `GET` with `q` (maximum 80 characters) and cursor pagination, 50 items by default and 100 at most.
- **`/api/tools/by-code/{code}`:** signed-in access; `code` is at most 16 characters; exact unique lookup on `Tool.label_code`.
- **Search:** uses trigram search on tool names (`ix_tool_name_trgm`, `pg_trgm`).
- **Responses:** schemas differ by role. Member responses never contain another person's identity, loan ID or reservation ID.
- **Logging:** logs hold route templates, not query strings.
- **Web Client:** typed entry is always available. US-010 (scanning, Should) falls back to this flow.

## Tasks
- [ ] Add the `/api/tools/by-code/{code}` lookup to the Catalogue Module and API, with its response schema, authorisation and not-found problem code.
- [ ] Extend `GET /api/tools` search in the Catalogue Module for handover results (name match, label code, state and pagination), adding the trigram index on `Tool.name` if it does not exist yet.
- [ ] Build the Web Client handover entry screen with typed code and name search, preserving input after errors.
- [ ] Add Spanish and Catalan strings through the Localisation Module and show block and retired states as text.
- [ ] Add tests for roles, unknown codes and retired or blocked tools, and check the flow on Android and iOS browsers with camera access unavailable.

## Open Questions
- Assumption: US-007 creates the Catalogue Module, `Tool`, `/api/tools` and label code assignment. This story creates only `/api/tools/by-code/{code}`.
- US-017 also searches the catalogue through `/api/tools`. Assumption: whichever story is built first adds the shared name search, and the other reuses it.
- The PRD does not say whether typed codes ignore case, spaces or separators. Assumption: case and surrounding spaces are ignored.
- It is not settled whether name search should include retired tools. Assumption: an exact code finds them, marked as retired, and they cannot be selected for check-out.
- The PRD does not say whether search also covers category or description. Assumption: name only, plus exact code lookup.
