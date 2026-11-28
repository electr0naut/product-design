---
id: US-017
title: Browse and search the catalogue on a phone
epic: E03
traces_to: [BR-004, NFR-001, NFR-014, NFR-016]
depends_on: [US-001, US-002, US-007]
components: [Web Client, API Application, Catalogue Module, /api/tools, /api/tools/{id}, Tool]
creates: []
priority: Must
estimate: M
status: Draft
---

# US-017: Browse and search the catalogue on a phone

**As a** member, **I want** to browse and search the lending point's catalogue on my phone, **so that** I can find the tool I need.

## Acceptance Criteria
- [ ] Given a signed-in member, when they open the catalogue on a current Android or iOS browser, then they see a paginated list of tools, 50 per page by default, and can open a tool without using a camera
- [ ] Given tools in the catalogue, when the member searches by name, then matching tools are shown, and clearing the search returns the full list
- [ ] Given a search with no matches or a failed request, when the result is shown, then the screen says which of the two happened, keeps the search text and, after a failure, offers a retry
- [ ] Given no valid session, when someone requests the catalogue, then the server refuses and returns no tool data
- [ ] Given the NFR-001 test connection, data volume and load in the technical design, when catalogue loading is measured, then the 95th percentile from user action to a usable list is under 2 s, for both first and later visits
- [ ] Given a keyboard, screen reader, zoom or contrast check against WCAG 2.1 AA, when the member browses, searches, pages and opens a tool, then each step can be completed and status messages are announced

## Technical Notes
- `GET /api/tools` takes `q` (maximum 80 characters) and `cursor`. The page size is at most 100. `GET /api/tools/{id}` serves the tool view.
- Name search uses the trigram index `ix_tool_name_trgm` on `Tool`.
- Member response schemas contain no other person's identity, loan ID or reservation ID.
- Personal responses use `Cache-Control: no-store`. Request logs hold no query strings.
- Initial compressed JavaScript and CSS must stay under 200 KB.

## Tasks
- [ ] Add or complete name search and cursor pagination on `GET /api/tools` in the Catalogue Module, checking the query plan for `ix_tool_name_trgm`
- [ ] Add the member response schemas for `/api/tools` and `/api/tools/{id}`, with role and privacy tests
- [ ] Build the phone-first catalogue list, search and tool view in the Web Client, with empty, error and retry states
- [ ] Run accessibility checks (automated and manual) and current Android and iOS browser checks, and fix the findings
- [ ] Add a performance test with 500 tools and the NFR-001 connection profile, and check the Web Client size budget

## Open Questions
- Assumption: retired tools are hidden from the member catalogue. The PRD does not say.
- Assumption: tools without complete safety text, and blocked tools, stay visible. They cannot be reserved. Confirm what the list should show for them.
- Assumption: search matches the tool name only. Category browsing or filtering and description search are not specified.
- Assumption: browsing order is by name.
- The NFR-001 test definition is a design proposal and needs confirmation.
- Assumption: US-007 creates the Catalogue Module, `Tool`, its search index, `/api/tools` and `/api/tools/{id}`. This story adds member reading and search. The safety text display belongs to US-009, and photos belong to US-014.
- The Spanish and Catalan text mechanism is cross-cutting (US-066). Assumption: screen text from this story goes into its translation files.
