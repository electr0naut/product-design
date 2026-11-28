---
id: US-006
title: Read the lending point's layered privacy notice
epic: E01
traces_to: [BR-002, NFR-015]
depends_on: [US-002]
components: [Loan Text Module, Localisation Module, API Application, Web Client, PostgreSQL Database, /api/privacy-notice, LoanTextVersion, UserAccount]
creates: [Loan Text Module, /api/privacy-notice, LoanTextVersion]
priority: Must
estimate: M
status: Draft
---

# US-006: Read the lending point's layered privacy notice

**As a** member, **I want** to read the lending point's layered privacy notice, including wherever the product collects my data from me, **so that** I know how my data is used.

## Acceptance Criteria
- [ ] Given a published notice, when a person without a session opens it in Spanish or Catalan, then they see the current version in that language, with a short layer first and the full notice one step away
- [ ] Given a person is on a screen that collects data from them, including the existing sign-in and recovery screens, when they open the notice link and return, then they can read it before submitting and do not lose what they entered
- [ ] Given a new notice version, when it is published with both Spanish and Catalan content, then both share one version number and become current together, and earlier versions stay unchanged
- [ ] Given a publication that is missing or has blank content in either language, when it is submitted, then nothing is published and the current version stays in place
- [ ] Given no notice is published or it cannot be loaded, when a person opens it, then the screen says it is unavailable, in their language, and shows no empty or placeholder text as the notice

## Technical Notes
- **Endpoint:** `/api/privacy-notice` (GET with `lang=es|ca`; no authentication).
- **Entity:** `LoanTextVersion` with kind `privacy_notice`. The model also allows `loan_rules` and `general_safety`, which US-027 uses. `published_by` references a `UserAccount`.
- The application database role cannot update or delete published versions.
- Escape or safely render the notice content, within the Content Security Policy.
- Provide one reusable notice link in the Web Client. Every later screen that collects data from a person must use it, including invitation acceptance (US-001), member registration (US-005), fault reports (US-037) and disputes (US-059). With assisted collection, the volunteer shows or reads the notice.
- Meet WCAG 2.1 AA for the notice and link, and fit the longer language on a phone screen.
- The legal wording is release task T-05 and the interview notice is part of T-03. Neither is software work in this story.

## Tasks
- [ ] Add the `LoanTextVersion` migration with its constraints and append-only role grants in the PostgreSQL Database
- [ ] Add the Loan Text Module service that publishes both languages in one transaction and returns the current version
- [ ] Add a scripted publish command that uses the Loan Text Module, records the publishing `UserAccount` and uses clearly made-up text for development
- [ ] Add public `/api/privacy-notice` to the API Application with language validation and an unavailable response
- [ ] Add the layered notice view and reusable link to the Web Client, with Localisation Module strings, and add the link to the sign-in and recovery screens
- [ ] Add tests for bilingual publication, immutability, public access, unavailable states, form preservation and accessibility rules

## Open Questions
- **Assumption:** this story publishes the notice by script. `/api/loan-texts` publication is left to US-027, which must depend on US-006 and reuse `LoanTextVersion` and the Loan Text Module. Confirm that scripted publication is enough until then.
- **Assumption:** both layers are held in the one `content` field with an agreed structure. The design does not define how layers are stored, and the adviser must decide what the short layer contains.
- **Assumption:** the publisher is an existing administrator account. In production, the first one comes from the command in US-001. The audit of publication is not covered here because NFR-005 is not traced, so confirm whether it is needed.
- Should data collection be blocked when no notice is published? **Assumption:** this story only shows the unavailable state. The pilot-entry checks must stop real data collection until an approved notice is published.
- Spanish and Catalan depend on the city choice. Equivalent meaning needs translation review, which automated checks cannot provide.
- The approved notice text, controller identity and legal adequacy depend on T-05 and qualified review.
