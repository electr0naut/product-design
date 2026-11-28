---
id: US-030
title: Show how to report a safety fault
epic: E05
traces_to: [BR-013, NFR-011]
depends_on: []
components: [WebClient, EdgeProxy, ApiService, SupportLog, Localisation, EG-Public, GET /support-info, LendingPoint]
priority: Must
estimate: M
status: Draft
---

# US-030: Show how to report a safety fault

**As a** member, **I want** to see how to report a safety fault, who is responsible and the fallback contact, **so that** I can report it from the first loan.

## Acceptance Criteria
- [ ] Given the site's safety contacts are configured and approved for public display, when a person opens the safety reporting page without signing in, then it shows how to report, who is responsible and the fallback contact, and says this is not an emergency channel.
- [ ] Given a signed-in member and no in-app fault form, when they look for how to report a fault, then they can reach the safety page from the app, and it gives a complete manual route without implying that an in-app submission is available.
- [ ] Given a contact is not approved for public display, when `GET /api/v1/support-info` is called, then that contact does not appear anywhere in the response.
- [ ] Given the contacts cannot be loaded or a required contact is missing, when the page is opened, then it clearly says the information is unavailable, directs the person to the lending point and keeps the not-emergency notice. It never shows blank or placeholder contacts as valid.
- [ ] Given Spanish or Catalan is selected, when the page is used on a phone with a keyboard, screen reader or enlarged text, then the content is available in that language, readable and navigable. It is designed and tested to WCAG 2.1 AA, with no conformity claim.

## Technical Notes
- `GET /api/v1/support-info` (`EG-Public`, no authentication) reads `LendingPoint.safety_contacts`, including the public-display flags. The response must be filtered on the server.
- The safety route is a page in `WebClient`. `Localisation` provides the `es` and `ca` message files.
- `EdgeProxy` rate limits and security headers apply to the public route.
- The page must be ready before the first loan (Gate C). The printed poster and member help belong to US-058.

## Tasks
- [ ] Define and validate the `LendingPoint.safety_contacts` structure (responsible person, fallback contact, report method, public-display flag), with synthetic staging data.
- [ ] Implement the safety contact part of `GET /support-info` in `ApiService` and `SupportLog`, with tests that unapproved contacts are never returned.
- [ ] Build the `WebClient` safety page and its public and signed-in entry points, including loading, missing-contact and failure states.
- [ ] Add `es` and `ca` `Localisation` messages, including the not-emergency notice, and have a person check that their meanings match.
- [ ] Run and record accessibility checks on the page at phone size.

## Open Questions
- Who receives safety reports, who is the fallback, what happens outside lending hours and how quickly reports must be checked are not settled. The pilot site must decide before Gate C. Assumption: the page makes no response-time or out-of-hours promise.
- The design has no endpoint or screen for editing safety contacts. Assumption: the operator sets them through installation configuration (`OpsToolkit`, US-051). This story needs only a `LendingPoint` record with synthetic data. If no earlier story creates that record, the first task includes it.
- If a required contact is not approved for public display, the public page cannot give a complete route, and the design defines no signed-in response with the other contacts. Assumption: Gate C requires a publicly displayable route for both the responsible person and the fallback.
- Assumption: multilingual text entered by the site, such as reporting instructions, is stored for each required language. The structure and who approves the translations are not settled.
- Members without a phone or app access need the route on paper or in person. Assumption: US-058 and the desk procedure cover this and must be ready before the first loan.
