---
id: US-066
title: Use the application in Spanish or Catalan
epic: E10
traces_to: [NFR-015, NFR-014]
depends_on: [US-002, US-005, US-006]
components: [Localisation Module, Web Client, API Application, Notification Module, UserAccount, Member, LoanTextVersion, /api/privacy-notice]
creates: []
priority: Must
estimate: L
status: Draft
---

# US-066: Use the application in Spanish or Catalan

**As a** member, **I want** to use the application in Spanish or Catalan, **so that** I can understand screens and messages in my language.

## Acceptance Criteria
- [ ] Given any screen that exists when this story is built, including sign-in and recovery before authentication, when I select Spanish or Catalan, then all interface text, validation messages and errors translated from stable problem `code` values appear in that language, and the page declares that language for assistive technology.
- [ ] Given a member whose `Member.preferred_language` is `es` or `ca`, when the application sends them an account email or shows them the privacy notice after sign-in, then the version in that language is used by default.
- [ ] Given I change language while completing a form, when the screen updates, then the data I entered is kept and I am not sent back to the start of the task.
- [ ] Given a translation key or placeholder that is missing or does not match between Spanish and Catalan, when CI runs, then the build fails and names the key.
- [ ] Given the longer of the two texts on a phone screen or at increased zoom, when I use the language selector and the existing core screens with a keyboard or screen reader, then text is not clipped, controls remain operable and the selector meets the WCAG 2.1 AA checks for labels, focus and contrast.
- [ ] Given an unsupported or missing language value, when a screen or message is requested, then the configured default supported language is used, no raw translation key is shown, and an unsupported value is not saved as a preference.

## Technical Notes
- US-002 creates the Localisation Module, Web Client, API Application, Notification Module and `UserAccount`. This story completes the Spanish and Catalan catalogues, language selection and completeness checks.
- `Member.preferred_language` (created by US-005) accepts only `es` or `ca`.
- `/api/privacy-notice?lang=es|ca` and `LoanTextVersion` (US-006) provide the versioned bilingual notice. Published text versions cannot be changed.
- API errors use a stable `code` that the Web Client translates.
- Account emails use bilingual versioned templates in the recipient's language.
- Later stories add their own screen, message and email text in both languages, and the completeness check applies to them. Loan and safety text publication belongs to US-027.
- Automated accessibility rules do not replace manual WCAG testing or translation review (T-10).

## Tasks
- [ ] Add the language selector to the Web Client in the Localisation Module, including before sign-in, and keep form state when the language changes.
- [ ] Move existing Web Client text and problem `code` messages into Spanish and Catalan catalogues in the Localisation Module.
- [ ] Apply the language preference from `Member.preferred_language` in the API Application and Web Client, with validation and the default-language rule.
- [ ] Select Spanish or Catalan templates for existing Notification Module emails and the matching `LoanTextVersion` from `/api/privacy-notice`.
- [ ] Add CI checks in the Localisation Module for missing keys and mismatched placeholders.
- [ ] Add automated accessibility rules and longer-text layout checks for existing Web Client screens.

## Open Questions
- Assumption: the languages are Spanish and Catalan. The PRD says they are confirmed after the city is chosen.
- Assumption: Spanish is the default when there is no preference. Neither the PRD nor the design sets a default.
- Assumption: the choice made before sign-in, and by users without a linked `Member`, is kept on the device. `UserAccount` has no language field. The owner needs to decide whether their preference must follow them across devices, and which language their emails use, including invitations.
- Assumption: a member can change their own saved language. The design's `/api/members/{id}` is for volunteers, and no endpoint is defined for a member to do this. Until one is agreed, a member's change applies on the device only, and a volunteer updates `Member.preferred_language`.
- It is not settled whether a device choice overrides the saved preference. Assumption: an explicit choice on the device applies to screens, and the saved preference applies to emails.
- Who reviews that the Spanish and Catalan texts have equivalent meaning is not named.
- US-002 creates the Localisation Module. Some earlier stories with screens do not depend on this story. Assumption: this story translates whatever exists when it is built. Re-estimate if much untranslated text has built up.
