---
id: US-058
title: Provide member help and a poster for getting started
epic: E09
traces_to: [BR-031, BR-029, NFR-011, NFR-014]
depends_on: [US-001, US-002, US-005, US-007, US-019, US-021, US-030, US-056]
components: [WebClient, Localisation, "GET /api/v1/support-info", LendingPoint]
priority: Must
estimate: M
status: Draft
---

# US-058: Provide member help and a poster for getting started

**As a** member, **I want** short help and a poster explaining how to join, reserve and return, **so that** I can get started.

## Acceptance Criteria
- [ ] Given a person opens member help on a phone in a site language, when they read it, then it briefly explains how to join, reserve and return. It says the pilot is for adults, that accounts are by invitation and that the privacy notice is provided before data is collected.
- [ ] Given a person has no email, suitable phone or online confidence, when they read the poster or help, then it explains that they can ask a volunteer to create their record and reserve for them, and does not require an app account.
- [ ] Given the poster is printed in each site language, when it is checked at its intended size, then the join, reserve and return steps are readable without the app or a camera, meaning does not rely on colour alone, and a person has confirmed equivalent meaning.
- [ ] Given the in-app help, when it is tested with a keyboard, screen reader and enlarged text, then headings, links and steps are usable. It is designed and tested to WCAG 2.1 AA, with issues recorded and no conformity claim.
- [ ] Given a person needs to report a safety fault, when they use the help or poster, then they can find the manual safety route, and it says this is not an emergency channel. No unapproved contact is shown, and no unreleased in-app fault form is implied.
- [ ] Given support contacts or help content cannot be loaded, or a required site detail is missing, when help is opened or the poster is prepared, then the gap is stated and the person is directed to the lending point. A poster with blank or placeholder details is not marked ready.

## Technical Notes
- Help pages are in `WebClient`. The poster is a printable document. Both use Spanish and Catalan text held in `Localisation`.
- `GET /api/v1/support-info` returns only contacts approved for public display. US-030 delivers the safety contact part and safety page.
- Site languages come from `LendingPoint.languages`, using the language selection from US-056.
- The help and poster must not word or style "Available" as safe, inspected or certified.
- Printable output must not fetch remote resources.
- Both must be ready before the first loan.

## Tasks
- [ ] Write the short join, reserve and return content, including the assisted route, as `es` and `ca` `Localisation` messages.
- [ ] Build the `WebClient` help page with sign-in and safety page links, and with loading and unavailable states.
- [ ] Create the self-contained printable poster in the site's languages, with the safety route and the not-emergency notice.
- [ ] Record meaning, print readability and accessibility checks of the `WebClient` page and the poster, and test missing or unapproved contact details.

## Open Questions
- Assumption: member help is readable without signing in, because people who have not joined need it. The poster is static.
- Who may join, how they ask for an invitation and where they go are set by the association and not settled. Assumption: the text directs them to the lending point without adding criteria beyond adult eligibility.
- Collection and return place, hours and rules are not settled. Assumption: the site supplies approved wording. If the help does not read the configured lending rules, someone must update the text and poster when rules change. The owner of that update is unnamed.
- The documents do not say how site-written wording is stored in each language or who translates and approves it.
- The poster size, display places and how safety contacts on it are kept current are undecided. Assumption: it is reissued when they change.
- The required pilot languages are undecided.
