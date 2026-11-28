---
id: US-009
title: Read a tool's safety instructions and warnings
epic: E02
traces_to: [BR-003, NFR-015]
depends_on: [US-002, US-007, US-066]
components: [Web Client, API Application, Catalogue Module, Localisation Module, Tool, ToolSafetyVersion, GET /api/tools/{id}]
creates: []
priority: Must
estimate: S
status: Draft
---

# US-009: Read a tool's safety instructions and warnings

**As a** member, **I want** to read a tool's safety instructions and warnings, **so that** I can consider them before borrowing it.

## Acceptance Criteria
- [ ] Given a signed-in member and a tool with current safety text, when they open the tool on a phone in Spanish or Catalan, then they see the current instructions and warnings in that language.
- [ ] Given a tool marked as having no specific warning, when the member opens it, then the page says that no specific warning is recorded. It does not say or suggest that the tool is safe, inspected or certified.
- [ ] Given a volunteer has published new safety text, when the member next loads the tool, then only the new current version is shown.
- [ ] Given a tool without complete safety text, when the member opens it, then the page clearly says that safety information is not yet recorded. It does not present this as "no warnings".
- [ ] Given a signed-out visitor, when they open the tool page, then no tool data is returned and they are asked to sign in.
- [ ] Given a load failure, when the member opens the tool, then an error with a retry option is shown, not an empty safety section.

## Technical Notes
- Components: Web Client, Catalogue Module, Localisation Module and API Application.
- Endpoint: `GET /api/tools/{id}` (signed in).
- Entities: `Tool` and `ToolSafetyVersion`, using `current_safety_version_id`.
- The response includes the safety version ID so the acknowledgement flow can refer to the exact text shown. This story records no acknowledgement.
- The member response excludes other people's identities, including who published the text, and any loan or reservation IDs.
- Safety text is escaped on output. Layouts must fit the longer of the two languages.

## Tasks
- [ ] Extend the member response of `GET /api/tools/{id}` in the Catalogue Module with the current safety version and a completeness indicator.
- [ ] Build the phone-first tool safety view in the Web Client, including missing-text, no-specific-warning and error states.
- [ ] Add the Spanish and Catalan interface strings to the Localisation Module.
- [ ] Add tests for language, current version, response privacy and signed-out access.
- [ ] Run keyboard, screen reader, zoom and contrast checks on the Web Client view and fix any findings.

## Open Questions
- Assumption: this story provides the tool page itself. Finding it through catalogue browsing belongs to the catalogue browse story.
- Assumption: a member can switch between Spanish and Catalan using the mechanism from US-066.
- General safety text and loan rules are published and acknowledged through the loan text stories. Assumption: this view shows only the tool-specific safety text.
- What members see for a retired tool is not settled. Assumption: the page shows it as retired and not lendable, with its safety text still readable.
- How members without a smartphone or account read this before borrowing is not covered here. Assumption: assisted acknowledgement in the handover flow shows them the text.
- Who checks that the Spanish and Catalan safety text is equivalent is not named. The software can only require that both are present.
