---
id: US-014
title: Read a tool's safety instructions and warnings
epic: E02
traces_to: [BR-021, NFR-011]
depends_on: [US-002, US-003, US-007, US-008]
components: [Catalogue, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /tools/{id}, GET /text-versions, POST /text-versions, Tool, LendingPoint, TextVersion, TextTranslation, AuditEvent]
creates: [GET /text-versions, POST /text-versions]
priority: Must
estimate: L
status: Draft
---

# US-014: Read a tool's safety instructions and warnings

**As a** member, **I want** to read each tool's safety instructions and warnings, **so that** I know what to consider before borrowing it.

## Acceptance Criteria
- [ ] Given a tool with published safety text, when a signed-in member opens it on a phone, then they see the current instructions and warnings from the lending organisation in the selected site language.
- [ ] Given a tool with no published safety text, when it is opened, then "Safety information not provided" is shown in the selected language. Nothing says or suggests there are no risks, or that the tool is safe, inspected or certified.
- [ ] Given a volunteer or coordinator, when they publish safety text in every language the site requires, then a new immutable version becomes current, earlier versions remain, and the publication is audited.
- [ ] Given safety text missing a required language, when publication is attempted, then it is refused. The entered text is kept, and the previous version stays current in all languages.
- [ ] Given a member session, or a volunteer publishing a text kind other than safety, when `POST /text-versions` is called, then the server returns 403 and publishes nothing.
- [ ] Given the safety view, when it is tested with keyboard, screen reader and enlarged text against WCAG 2.1 AA, then results and any gaps are recorded. Warnings do not rely on colour alone, and no conformity claim is made.

## Technical Notes
- Safety text is a `TextVersion` of kind `safety` with a `tool_id`, plus one `TextTranslation` per language. Required languages come from `LendingPoint.languages`.
- `GET /tools/{id}` returns `safety_text`, `safety_text_status` (`provided` or `not_provided`) and `safety_text_version_id`.
- `POST /text-versions` allows volunteers and coordinators for safety text and only coordinators for other kinds. Publication and its `AuditEvent` commit together.
- Text is escaped on output. Member responses contain no other person's identity.
- Acknowledgement of the current version is US-026. Whether missing text blocks lending is the `missing_safety_text_blocks` lending rule, enforced outside this story.

## Tasks
- [ ] Add `GET /text-versions` in `Catalogue` and `ApiService`, with kind and tool filters.
- [ ] Add `POST /text-versions` with per-kind role policy, required-language validation, safe version numbering, immutability and `AuditEvent`.
- [ ] Add current safety text and its status to `GET /tools/{id}`, with language and missing-text tests.
- [ ] Build the staff safety text editor and publish screen in `WebClient`, keeping input after errors.
- [ ] Build the member tool view in `WebClient` with `es` and `ca` labels in `Localisation`, including the not-provided state.
- [ ] Run and record automated and manual accessibility checks on the safety view and editor.

## Open Questions
- Who writes, translates and approves safety text is not settled. Assumption: the staff member who publishes is entering text the lending organisation has approved, with no in-app approval step.
- Whether missing safety text blocks lending must be decided before Gate C. The design gives the setting no default.
- Safety text in only one language must be resolved before it is shown in another. Assumption: all site-required languages are needed to publish. The required languages are still to be confirmed.
- Assumption: as the earliest story that needs them, this one creates `GET /text-versions` and `POST /text-versions`. This also takes up the later publishing owner that US-007 asks for: the API lets coordinators publish other kinds, but only the safety editor is built here. Screens for publishing privacy notices, loan rules and app terms still need an owner.
- Assumption: members reach this view through a tool page. Catalogue browsing is US-016, which should keep this safety view when it links to a tool. US-026 should show the same text.
- Assumption: text is plain text, with no attachments or rich formatting.
