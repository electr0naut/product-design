---
id: US-014
title: Read a tool's safety instructions and warnings
epic: E02
traces_to: [BR-021, NFR-011]
depends_on: [US-002, US-007, US-008]
components: [Catalogue, WebClient, Localisation, ApiService, PrimaryDatabase, GET /tools/{id}, GET /text-versions, POST /text-versions, Tool, TextVersion, TextTranslation, AuditEvent]
priority: Must
estimate: M
status: Draft
---

# US-014: Read a tool's safety instructions and warnings

**As a** member, **I want** to read each tool's safety instructions and warnings, **so that** I know what to consider before borrowing it.

## Acceptance Criteria
- [ ] Given a tool with published safety text, when a signed-in member opens it on a phone, then the current version supplied by the lending organisation is shown in their language, and the response contains no other person's identity.
- [ ] Given a tool without safety text, when anyone opens it, then it shows "Safety information not provided" in the interface language and never says or implies that there are no risks.
- [ ] Given a volunteer or coordinator has safety text in every language the site requires, when they publish it, then a new version becomes current, earlier versions stay unchanged and the publication is audited. A member cannot publish.
- [ ] Given a translation is missing for a required language, when someone tries to publish, then publication is refused, the entered text is kept and the previous version stays current. Text is never silently shown in another language.
- [ ] Given the safety text cannot be loaded, when the tool page is shown, then it says loading failed and offers a retry. It does not show this as "not provided".
- [ ] Given the tool page and publishing form, when they are tested against WCAG 2.1 AA with keyboard, screen reader and enlarged text, then headings, warnings and controls are usable, meaning does not rely on colour alone, issues are recorded and nothing presents a tool as safe, inspected or certified.

## Technical Notes
- Safety text is a `TextVersion` of kind `safety` linked to a `Tool`, with one `TextTranslation` per language. Published versions are immutable.
- `GET /tools/{id}` returns `safety_text`, `safety_text_status` and `safety_text_version_id`.
- `GET /text-versions?kind=safety&tool_id=` reads versions. `POST /text-versions` (`TextPublish`) allows volunteers and coordinators to publish safety text.
- Show the text as escaped plain content.
- Required languages come from the lending point configuration (`LendingPoint.languages`).
- Acknowledgement of the current version (US-026) and `missing_safety_text_blocks` at check-out are outside this story.

## Tasks
- [ ] Extend `TextVersion` and `TextTranslation` in `Catalogue` for tool safety text, with the tool link, version numbering and immutability.
- [ ] Add safety publishing and reading to `GET` and `POST /text-versions`, with role checks, required-language validation and `AuditEvent` writes.
- [ ] Add the safety text fields to `GET /tools/{id}` with a role-filtered response.
- [ ] Build the member tool page in `WebClient` with provided, not provided and loading-failed states, using `Localisation` messages in `es` and `ca`.
- [ ] Add the safety text publishing form to the `WebClient` staff tool screens.
- [ ] Add tests for versions, languages and roles, and record accessibility checks of the `WebClient` views.

## Open Questions
- Assumption: US-007 creates the `TextVersion` and `TextTranslation` tables and the base `/text-versions` endpoint. If not, move that work here and re-estimate.
- Who writes, translates and approves safety text is undecided. Assumption: any volunteer or coordinator may publish, as the technical design permits, with no in-app approval step.
- Whether missing safety text blocks lending must be chosen by the site before Gate C.
- Which languages the site and law require in the pilot is undecided.
- Assumption: if a member's preferred language is not one of the required, published languages, the page says the text is unavailable in that language and tells them to ask a volunteer. This must stay distinct from "not provided".
- The PRD does not say whether safety text can be withdrawn. Assumption: it can only be replaced by a new version.
- Assumption: members reach this page by a tool link until US-016 provides browsing.
