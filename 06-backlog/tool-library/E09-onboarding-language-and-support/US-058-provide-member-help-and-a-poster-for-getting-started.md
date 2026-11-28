---
id: US-058
title: Provide member help and a poster for getting started
epic: E09
traces_to: [BR-031, BR-029, NFR-011]
depends_on: [US-001, US-002, US-005, US-007, US-019, US-020, US-021, US-025, US-030, US-056]
components: [WebClient, Localisation, GET /support-info, LendingPoint]
creates: []
priority: Must
estimate: M
status: Draft
---

# US-058: Provide member help and a poster for getting started

**As a** member, **I want** short help and a poster explaining how to join, reserve and return, **so that** I can get started.

## Acceptance Criteria
- [ ] Given a person on a phone, signed in or not, when they open member help in a site language, then short steps explain how to join by invitation or with a volunteer's help, how to reserve and cancel, and how to return a tool. It does not offer open self-registration.
- [ ] Given a person without email, a suitable phone or online confidence, when they read the poster or help, then it explains how a volunteer can create their record and reserve for them, and that the privacy notice is given before their data is collected. It also says that borrowing is limited to adults (18+).
- [ ] Given the help page or poster, when a member looks for help or wants to report a fault, then it shows the approved support route and points to the safety reporting route. It says that fault reporting is not an emergency channel and never presents "Available" as meaning safe, inspected or certified.
- [ ] Given that `GET /support-info` fails, when the help page is opened, then the steps stay readable and the page clearly says that contacts could not be loaded and points to the poster or lending desk. It does not show an empty contact section as complete.
- [ ] Given the poster in each language the site requires, when it is printed at the intended size, then it is readable, matches the in-app help in meaning and does not rely on colour alone.
- [ ] Given the help page, when it is tested with a keyboard, a screen reader and enlarged text, then results and gaps against WCAG 2.1 AA are recorded, with no conformity claim without that testing.

## Technical Notes
- The help page is in `WebClient`, with its text in `Localisation` `es` and `ca` message files. The design adds no endpoint or entity for help.
- Contacts come from `GET /support-info` (created by US-030), which returns only fields approved for public display from `LendingPoint`.
- The poster is a printable document. Its wording follows the help page and the safety route from US-030.
- Return is a desk task: a volunteer checks the tool in (US-025). The help must not suggest that members record their own return.

## Tasks
- [ ] Build the short public help page in `WebClient`, with `es` and `ca` keys in `Localisation`.
- [ ] Show contacts on the help page from `GET /support-info`, with a failure state, and link the safety reporting page in `WebClient`.
- [ ] Link help from the `WebClient` sign-in and member views.
- [ ] Create the printable member poster in the site's languages, with wording matched to the `Localisation` help text.
- [ ] Check meaning equivalence and printed readability, and record accessibility checks of the `WebClient` page on pilot phone browsers.

## Open Questions
- Assumption: help is public so that people can read how to join before they have an account.
- How a resident asks to join, and any membership or adult eligibility steps before an invitation, are decided by the association. The wording needs its input.
- Collection hours, loan period, booking limits, missed-collection and renewal rules, and whether someone else may return a tool are undecided. Assumption: help and poster state only rules the site has confirmed and otherwise direct members to the lending desk. The page does not read configured rules.
- The poster's size, layout, web address and any QR code to the app are not specified. Assumption: it prints the site's address as text. Any QR code is separate from tool labels and needs site agreement.
- Which contacts may appear on a public poster needs controller approval. A printed poster can go out of date, so someone must own replacing it when contacts or steps change.
- Whether a draft poster needs "Tool Library" replaced by a cleared name before printing depends on the brand clearance decision.
