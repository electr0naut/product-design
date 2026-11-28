---
id: US-030
title: Show how to report a safety fault
epic: E05
traces_to: [BR-013, NFR-011]
depends_on: [US-007, US-008, US-014]
components: [SupportLog, ApiService, WebClient, Localisation, OpsToolkit, PrimaryDatabase, GET /support-info, "GET /tools/{id}", LendingPoint]
creates: [SupportLog, GET /support-info]
priority: Must
estimate: M
status: Draft
---

# US-030: Show how to report a safety fault

**As a** member, **I want** to see how to report a safety fault, who is responsible and the fallback contact, **so that** I can report it from the first loan.

## Acceptance Criteria
- [ ] Given configured safety contacts approved for public display, when anyone opens the safety reporting page, signed in or not, then it shows how to report, the responsible person and the fallback contact. It says that this is not an emergency channel.
- [ ] Given a member viewing a tool on a phone, when they look for how to report a fault, then a clearly labelled link opens the safety reporting page. This works without the in-app report form.
- [ ] Given a contact or internal field not approved for public display, when `GET /support-info` is called, then the response does not contain it.
- [ ] Given a missing responsible person, fallback contact or required site-language text, when the installation's launch readiness check runs, then it fails and names what is missing. If the page cannot load the contacts, it shows a clear error and never an empty contact section that looks complete.
- [ ] Given the page in each required site language, when it is tested against WCAG 2.1 AA with keyboard, screen reader and enlarged text, then results and gaps are recorded. Nothing relies on colour alone, and no conformity claim is made.

## Technical Notes
- Endpoint: `GET /api/v1/support-info` (`EG-Public`, no session). It reads `LendingPoint.safety_contacts`, including the public-display flags, and `LendingPoint.support_contacts`.
- `LendingPoint` comes from US-007. The design has no endpoint for editing contacts, so they are set through `OpsToolkit` configuration.
- `WebClient` holds the safety reporting page. Spanish and Catalan text uses `Localisation` message files.
- The page must not present any tool as safe, inspected or certified.

## Tasks
- [ ] Set up the `SupportLog` module with a public-field allow-list over the `LendingPoint` contacts.
- [ ] Add `GET /support-info` in `ApiService`, with tests that non-public fields are never returned.
- [ ] Add an `OpsToolkit` step to set and validate safety contacts, public-display flags and the launch readiness check.
- [ ] Build the safety reporting page in `WebClient` and link it from the tool view, with `es` and `ca` keys in `Localisation`.
- [ ] Run and record accessibility checks on the `WebClient` page on the pilot phone browsers.

## Open Questions
- Who receives safety reports, who is the fallback, what happens outside lending hours and how quickly reports must be checked are undecided. The pilot site must settle these before Gate C.
- If the responsible person or fallback contact is not approved for public display, a member could not see them. Assumption: both need approval for public display before launch, because the design defines no signed-in view of private contacts.
- Assumption: as the earliest story that needs them, this one creates `SupportLog` and `GET /support-info`. US-059 must depend on this story and not recreate them. This does not bring the deferred in-app time log into scope.
- The exact reporting instructions and not-emergency wording, including any emergency guidance, need approval by the pilot site and counsel.
- The format of `safety_contacts`, and where translated instructions are held, is not defined. Assumption: contacts are configuration and fixed instructions are message-file text.
- Printed posters and guides are covered by US-057 and US-058. They must repeat this route and the not-emergency statement.
