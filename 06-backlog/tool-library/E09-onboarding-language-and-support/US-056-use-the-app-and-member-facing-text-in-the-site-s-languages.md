---
id: US-056
title: Use the app and member-facing text in the site's languages
epic: E09
traces_to: [BR-029, NFR-011, NFR-014]
depends_on: [US-002, US-005, US-007]
components: [Localisation, WebClient, ApiService, MemberPrivacy, Catalogue, Lending, "GET /api/v1/me", "GET /api/v1/text-versions", "POST /api/v1/text-versions", LendingPoint, Member, TextVersion, TextTranslation]
priority: Must
estimate: L
status: Draft
---

# US-056: Use the app and member-facing text in the site's languages

**As a** member, **I want** the interface and member-facing text in the site's languages, with Spanish and Catalan supported by the system, **so that** I understand what I am doing.

## Acceptance Criteria
- [ ] Given a site configured for Spanish, Catalan or both, when a person uses the app, then only the site's configured languages are offered. If both are configured, the person can switch, and interface text, validation messages and translated error `code` values appear in the chosen language.
- [ ] Given `Localisation` receives a member's `preferred_language` and it is one of the site's languages, when member-facing interface text, an email template or a printable is rendered for that member, then it uses that language, even if the volunteer helping them uses another.
- [ ] Given a message key used by the interface, email or printables is missing or empty in `es` or `ca`, when the release check runs, then it fails and names the key and language. This applies even if the pilot site enables only one language.
- [ ] Given a `privacy_notice`, `loan_rules`, `safety` or `app_terms` version lacks a language the site requires, when publication is attempted, then it is refused and the previous version stays current. If a requested translation does not exist, the app says it is unavailable and never shows another language in its place without saying so.
- [ ] Given a person changes language while completing a form, when the page text changes, then the entered data is kept and no action is submitted.
- [ ] Given each configured language on a phone with a keyboard, screen reader or enlarged text, when the checked screens are used, then the page declares the correct language, longer text stays readable and controls stay usable. This is tested against WCAG 2.1 AA, with no conformity claim.

## Technical Notes
- `Localisation` holds the `es` and `ca` message files for the interface, email and printables. `WebClient` translates the API's error `code` values.
- `LendingPoint.languages` sets the site's languages. `Member.preferred_language` holds a member's language.
- Published `TextVersion` and `TextTranslation` records are immutable. A version needs every language the site requires.
- US-007, US-014 and US-026 own publishing for their text kinds. This story checks that the completeness rule is applied the same way to all of them.
- Each feature story adds its own message keys. This story provides the shared mechanism, language selection and release check, and closes gaps in keys already added.
- The release check belongs to the product code's CI pipeline. Passing it does not show that the two languages mean the same. A person must review that.
- Build this early. Several stories already use `Localisation` message files before this story is complete.

## Tasks
- [ ] Add or consolidate the shared `Localisation` loader and `es` and `ca` message file structure for `WebClient`, email and printables.
- [ ] Add language selection to `WebClient` from `LendingPoint.languages` and the preferred language, keeping form data and setting the page language.
- [ ] Add the CI release check for missing or empty keys and for hard-coded user-facing text, with failing-case tests.
- [ ] Add translations for API error `code` values in `Localisation`, with a test that every defined code has `es` and `ca` text.
- [ ] Add `ApiService` tests that all four `TextVersion` kinds refuse incomplete publication and report unavailable translations, fixing any gaps in `MemberPrivacy`, `Catalogue` or `Lending`.
- [ ] Record a human review of Spanish and Catalan meaning, plus layout and accessibility checks of `WebClient` screens at phone size. List any screens delivered later as not yet checked.

## Open Questions
- Which languages the site and law require in the pilot is undecided. The pilot provides those. Both languages, with equivalent meaning, are required before wider release.
- Who translates, who reviews equivalent meaning and who approves the text are not settled.
- The technical design names no response that gives `WebClient` the site's languages before sign-in. Assumption: they are added to an existing public response or the installation settings loaded from the API. The design needs updating to say which.
- Language precedence is not settled. Assumption: before sign-in, a matching browser language is used, otherwise a site default. After sign-in, a linked member's `preferred_language` applies. The site default is also not modelled.
- The member endpoints allow only volunteers and coordinators to change `preferred_language`. Assumption: a member's language switch lasts only for the current browser session, and a volunteer changes the saved preference.
- `Account` has no language field. Assumption: staff without a member record choose a language for the current session.
- If a member's preferred language is not configured for the site, the fallback is undecided. Assumption: the interface uses the site default and says so. Missing member-facing content is shown as unavailable, with advice to ask a volunteer.
- If the text added by earlier stories needs substantial extraction or correction, this will not fit 3 days. Assumption: split the shared mechanism and release check from the translation review and retrofit, under a backlog change.
