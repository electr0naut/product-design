---
id: US-007
title: Read the controller's layered privacy notice before data collection
epic: E01
traces_to: [BR-025, NFR-010, NFR-011]
depends_on: []
components: [MemberPrivacy, WebClient, Localisation, OpsToolkit, /api/v1/privacy-notices/current, /api/v1/text-versions, LendingPoint, TextVersion, TextTranslation, PrivacyNoticeRecord, AuditEvent]
priority: Must
estimate: L
status: Draft
---

# US-007: Read the controller's layered privacy notice before data collection

**As a** member, **I want** to read the controller's layered privacy notice before my data is collected, **so that** I know how it will be used.

## Acceptance Criteria
- [ ] Given a published notice, when a person who is not signed in opens it in an available site language, then they see the current version's short layer and can reach the full layer, without first giving any personal data.
- [ ] Given the notice screen, when a person reads it, then it is not presented as consent and is not combined with accepting terms or a waiver.
- [ ] Given a draft notice missing a translation required by the site, when publication is attempted, then it is refused and the previously published version stays current.
- [ ] Given a published version, when the notice changes, then a new version is published and the earlier text stays unchanged, so existing notice records still point to what was provided.
- [ ] Given no published notice or a failed load, when a person reaches a step that collects their data, then the app shows that the notice is unavailable and does not let that step continue.
- [ ] Given a phone, keyboard or screen reader, or enlarged text, when a person reads either layer or changes language, then headings, links and controls are usable and the content stays readable.

## Technical Notes
- `GET /api/v1/privacy-notices/current?lang=es|ca` is public. `GET /api/v1/text-versions` needs a session. For kind `privacy_notice`, `POST /api/v1/text-versions` is coordinator-only.
- Entities: `TextVersion` (kind `privacy_notice`) and `TextTranslation`. Published versions are immutable. `LendingPoint.languages` sets the required translations.
- This story creates `PrivacyNoticeRecord` and the `MemberPrivacy` recording interface (version, language, method, time, recorder where relevant). US-001 uses it at invitation acceptance and US-005 at assisted member creation. US-005 adds the `Member` foreign key.
- The controller supplies the notice content. Developers do not write legal text. Escape it on output; use no third-party scripts or trackers.
- This is the first E01 story to build. Account and `AuditEvent` foreign keys or writes that depend on US-001 are completed there. `TextVersion.tool_id` gets its foreign key when E02 creates `Tool`.
- Until US-001 to US-003 provide real coordinator sessions and audit writing, the publishing route stays denied in production. Test it with a test-only principal, and add audit coverage when US-001 is delivered.
- Design and test to WCAG 2.1 AA without claiming conformity.

## Tasks
- [ ] Add or reuse the `LendingPoint` migration, and add `TextVersion`, `TextTranslation` and `PrivacyNoticeRecord` migrations.
- [ ] Implement versioned publication for `privacy_notice` through `/api/v1/text-versions`, with required-language checks, immutability and coordinator-only policy.
- [ ] Implement `/api/v1/privacy-notices/current` and the notice recording interface in `MemberPrivacy`.
- [ ] Add the first-notice loading command to `OpsToolkit`, using the same validation as publication.
- [ ] Build the public layered notice page in `WebClient`, with Spanish and Catalan interface strings in `Localisation` and an unavailable state.
- [ ] Add tests for missing translations, version immutability, public access and role refusal, plus automated and manual accessibility checks.

## Open Questions
- **Assumption:** An `OpsToolkit` command loads the controller-supplied first notice. The design requires a notice to accept the first coordinator's invitation, but only a coordinator can publish through the API. The design needs updating, including how this load is attributed: `PrivacyNoticeRecord` and `TextVersion` references to accounts need care before any account exists.
- **Assumption:** Both layers are held in each translation's single `content` field using a defined heading structure. The design does not model layers.
- **Assumption:** Publishing means creating a complete version. There is no in-app draft editor or approval workflow.
- The notice content, controller identity and contacts, required languages and any legal duty to show a new version to existing members need controller or qualified review before Gate B.
- The PRD also requires member app terms stating who provides the app and who lends the tools. The design has an `app_terms` text kind, but no E01 story clearly owns publishing and showing it. **Assumption:** it is not part of this story. The owner should assign it before the first loan.
- Notice provision for Discovery interviews is a separate manual need and is not delivered here.
