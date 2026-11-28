---
id: US-056
title: Use the app and member-facing text in the site's languages
epic: E09
traces_to: [BR-029, NFR-011, NFR-014]
depends_on: [US-002, US-005, US-007, US-014]
components: [Localisation, WebClient, ApiService, MemberPrivacy, EmailGateway, GET /me, GET /privacy-notices/current, GET /text-versions, POST /text-versions, "PATCH /members/{id}", Member, LendingPoint, TextVersion, TextTranslation]
creates: []
priority: Must
estimate: L
status: Draft
---

# US-056: Use the app and member-facing text in the site's languages

**As a** member, **I want** the interface and member-facing text in the site's languages, with Spanish and Catalan supported by the system, **so that** I understand what I am doing.

## Acceptance Criteria
- [ ] Given a site that requires one or both of Spanish and Catalan, when a member uses the screens and account emails built so far, then the interface, errors and emails appear in a required language. This follows the member's preferred language where the site provides it, even if a volunteer at the desk uses another language.
- [ ] Given an interface, email or printable message key that is missing from either the `es` or `ca` file, when the release check runs, then it fails and names the key and the language.
- [ ] Given a new privacy notice, loan rules, safety text or app terms version that lacks a language the site requires, when publication is attempted, then it is refused. The previously published version stays current.
- [ ] Given a requested language with no published translation of a versioned text, when it is shown, then the app says the text is unavailable and does not silently substitute another language or version. Missing safety text is shown as "Safety information not provided" and never as "no risks".
- [ ] Given Spanish and Catalan member-facing text, when it is released for pilot use in a language, then a named person has reviewed it for equivalent meaning and the result is recorded. Both languages must pass this review before wider release.
- [ ] Given the member screens in each required language, when they are tested on a phone with a keyboard, a screen reader and enlarged text, then longer text stays readable and usable and the page declares its language. Results and gaps against WCAG 2.1 AA are recorded, with no conformity claim without that testing.

## Technical Notes
- US-007 creates `Localisation`, its `es` and `ca` message files, the missing-key release check, `LendingPoint`, `TextVersion` and `TextTranslation`. This story applies and completes them and does not recreate them.
- `Localisation` covers the interface, email and printables. `WebClient` translates API error `code` values.
- The site's required languages come from `LendingPoint.languages`. A member's preference is `Member.preferred_language`, changed by staff through `PATCH /members/{id}`.
- `GET /me` supplies the signed-in context. `EmailGateway` messages from earlier stories, such as recovery, use `Localisation` templates.
- `POST /text-versions` (US-014) and the privacy notice publishing path (US-007) must apply the same required-language rule. A published version is immutable.
- Later stories add their own `es` and `ca` keys, including reminder emails. The release check covers them as they arrive.

## Tasks
- [ ] Apply language selection in `WebClient` using `Localisation`, `LendingPoint.languages`, `GET /me` and `Member.preferred_language`, including a language choice on public pages.
- [ ] Move any remaining hard-coded interface text and `ApiService` error code messages into `Localisation` files, and extend the missing-key release check to email and printable keys.
- [ ] Localise the existing account `EmailGateway` templates through `Localisation`.
- [ ] Verify and fill gaps in required-language checks for `POST /text-versions` and the `MemberPrivacy` publishing service, with tests that a refused publication leaves the current `TextVersion` unchanged.
- [ ] Add unavailable-translation states in `WebClient` for `GET /privacy-notices/current` and `GET /text-versions`, including the safety text wording.
- [ ] Produce a side-by-side export of `Localisation` and `TextTranslation` content for meaning review, and record the review result.
- [ ] Run and record phone and accessibility checks on `WebClient` member screens in both languages.

## Open Questions
- Which languages the site and law require in the pilot is undecided. Both languages are required before wider release. The site and qualified review must settle the pilot set.
- Who translates, reviews meaning and approves wording is not named. Assumption: the controller approves legal and safety text, and the product team prepares interface text.
- The design stores a preferred language on `Member` only. How the language is chosen for accounts without a member record and for signed-out visitors is not settled. Assumption: a visible choice among the site's languages, defaulting to a site language, with no new account field.
- Whether a member can change their own preferred language is not settled; `PATCH /members/{id}` is for volunteers and coordinators. Assumption: staff change it, and an on-screen choice does not update the stored value.
- Assumption: the release check requires both `es` and `ca` keys even if the pilot site provides only one language. Versioned site text is required only in the languages in `LendingPoint.languages`.
- This story's coverage checks apply to screens that exist when it is done. Assumption: meaning review and accessibility testing are repeated on the full set before launch. A named owner and a point in the release checklist are needed.
- The PRD requires member app terms, and US-007 notes that no story displays them. This story applies the language rule to `app_terms` but does not add that display. An owning story is still needed.
