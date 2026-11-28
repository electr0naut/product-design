---
id: US-011
title: Member scans a tool label during their own handover
epic: E02
traces_to: [BR-015, NFR-004, NFR-016]
depends_on: [US-009, US-010, US-028]
components: [Web Client, API Application, Catalogue Module, Identity Module, GET /api/tools/by-code/{code}, GET /api/tools/{id}]
creates: []
priority: Should
estimate: M
status: Draft
---

# US-011: Member scans a tool label during their own handover

**As a** member, **I want** to scan a tool label during my handover after signing in, **so that** I can confirm I am looking at the right tool.

## Acceptance Criteria
- [ ] Given a signed-in member in their handover, when they scan the label of the tool concerned, then its name and code are shown with a clear match and access to its safety information.
- [ ] Given the member scans a different tool's label, when it is identified, then a mismatch is clearly shown, the handover's tool is not changed and no acknowledgement is recorded.
- [ ] Given a signed-out person, when they open a label link, then no tool data is shown until they sign in. After sign-in they return to that tool on the same installation.
- [ ] Given denied camera access or a failed scan, when the member continues, then they can type the code or ask the volunteer, without restarting the handover.
- [ ] Given any member lookup, including a tool on loan or reserved by someone else, when the response is returned, then it contains no other person's identity, loan ID or reservation ID.
- [ ] Given an unknown or malformed code, when a member scans or types it, then no tool is shown and an explanation is given.

## Technical Notes
- Components: Web Client, Catalogue Module, Identity Module and API Application.
- Endpoints: `GET /api/tools/by-code/{code}` (signed in) and `GET /api/tools/{id}` for the safety view.
- The label link contains only the random code. The code gives no access by itself, and the connection uses TLS.
- The route kept through sign-in must be limited to same-origin paths to prevent open redirects.
- Scanning does not check out a tool or record an acknowledgement.
- Request logs record route templates, not full URLs.

## Tasks
- [ ] Add the label link route to the Web Client, with a safe return after sign-in through the Identity Module.
- [ ] Apply and test the member response schema for `GET /api/tools/by-code/{code}` in the Catalogue Module.
- [ ] Add scanning to the Web Client member handover screen, with match and mismatch states and typed fallback.
- [ ] Add tests in the API Application for signed-out access, foreign redirects, response privacy and unknown codes.
- [ ] Test the Web Client flow on Android and iOS, using both the in-app scanner and the phone's own camera app.

## Open Questions
- This is Should work and is not funded.
- The PRD does not define the member's "handover" screen. Assumption: it is the own-phone acknowledgement flow from US-028.
- Assumption: a match is a visual check only. It is not stored and is not required to acknowledge or check out.
- What a volunteer or member sees when they open a label link outside a handover is not settled. Assumption: the tool's page from US-009.
- Whether code lookups need a specific rate limit is not settled. Assumption: the general limits apply.
- Safe return after sign-in is not described in the design. Assumption: this story adds it if the sign-in story does not.
