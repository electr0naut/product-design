---
id: US-007
title: Read the layered privacy notice before data is collected
epic: E01
traces_to: [BR-025, NFR-010, NFR-011]
depends_on: []
components: [MemberPrivacy, ApiService, WebClient, Localisation, PrimaryDatabase, OpsToolkit, GET /privacy-notices/current, LendingPoint, TextVersion, TextTranslation]
creates: [MemberPrivacy, ApiService, WebClient, Localisation, PrimaryDatabase, OpsToolkit, GET /privacy-notices/current, LendingPoint, TextVersion, TextTranslation]
priority: Must
estimate: XL
status: Draft
---

# US-007: Read the layered privacy notice before data is collected

**As a** member, **I want** to read the controller's layered privacy notice before my data is collected, **so that** I know how it will be used.

## Acceptance Criteria
- [ ] Given a published notice, when a person who is not signed in opens it on a phone in Spanish or Catalan, as provided by the site, then they see the current version's short layer first and can open the full layer, without giving any personal data.
- [ ] Given the notice page, when it is read, then it asks for no consent and bundles no acceptance of terms or a waiver. It uses no optional trackers or third-party scripts.
- [ ] Given a draft missing any language the site requires, when the operator tries to publish it, then publication is refused and the previously published version stays current.
- [ ] Given a published version, when the notice changes, then a new numbered version is published and the earlier version's text is unchanged and retained, so that later records can refer to exactly what was provided.
- [ ] Given no published notice or no translation for the requested language, when the notice is requested, then no other version or language is silently substituted. The page clearly says the notice is unavailable.
- [ ] Given the notice page, when it is used with a keyboard, a screen reader or enlarged text, then both layers can be read and operated, with adequate contrast. It is tested against WCAG 2.1 AA, with no conformity claim without that testing.

## Technical Notes
- Endpoint: `GET /api/v1/privacy-notices/current?lang=es|ca` is public. Errors use `{code, message, details, request_id}`.
- `TextVersion` uses kind `privacy_notice`, with one `TextTranslation` per language. A published version is immutable.
- `TextVersion.tool_id` is used only for safety text. The E02 migration that creates `Tool` adds its foreign key.
- `LendingPoint` is a single row; the site's required languages come from it.
- As the first story in build order, this one sets up the FastAPI application, the React/TypeScript client, PostgreSQL with migrations, and the `es` and `ca` message files. A release check fails on missing keys.
- The controller supplies the notice wording. The product team does not write it.
- Recording who received which version, how and when happens in US-005 (assisted members) and US-001 (invitees), using `PrivacyNoticeRecord`. Those flows must show or provide the notice before collection.

## Tasks
- [ ] Set up the `ApiService` skeleton with the error format and `PrimaryDatabase` migrations, with lint, type, test and build checks.
- [ ] Set up the mobile-first `WebClient` shell and `Localisation` message files for `es` and `ca`, with the missing-key release check.
- [ ] Add `LendingPoint`, `TextVersion` and `TextTranslation` migrations in `PrimaryDatabase`, with published-version immutability.
- [ ] Add the `MemberPrivacy` publishing service and an `OpsToolkit` command that loads site languages and publishes a supplied notice, checking all required translations.
- [ ] Add `GET /privacy-notices/current` in `MemberPrivacy` and `ApiService`, including the unavailable cases.
- [ ] Build the public layered notice page in `WebClient`, with safe text rendering and an unavailable state.
- [ ] Add `WebClient` accessibility and phone tests, and `MemberPrivacy` publication, versioning and missing-language tests, using synthetic text.

## Open Questions
- This story exceeds 3 days because it includes the project foundation. Suggested split before scheduling: (a) application, database, client and localisation skeleton; (b) text versions and the publish command; (c) public endpoint, page and accessibility testing. The PRD story map would need new IDs.
- Assumption: as the first story that needs them, this one creates the application skeletons, `MemberPrivacy`, `Localisation`, `OpsToolkit` and the text and lending-point tables. Later stories that use them, including US-051 and US-056, must depend on it. Assumption: production proxy, provisioning and monitoring are left to E08.
- Assumption: the notice is first published by an `OpsToolkit` command, because the first coordinator must be able to read it before any account exists. The design's `POST /text-versions` needs a signed-in coordinator or volunteer and is not built here. A later story must own it and coordinator publishing of notices, and depend on US-003 and this story. The command's publication is not audited, because `AuditEvent` does not exist yet; the Engineering Lead should confirm that deployment evidence is enough.
- `TextTranslation` has one `content` field. Assumption: it holds both layers in a simple structured format. The format, and what each layer must contain, need controller and technical agreement.
- Assumption: the unavailable case returns 404, and account setup and member creation cannot proceed without a current published notice.
- The PRD requires member app terms to say who provides the app and who lends the tools. The design has an `app_terms` text kind, but no E01 story or public endpoint displays it. An owning story is needed before the first member uses the app.
- Which languages the site and law require, who translates and approves the wording, and whether the notice is adequate need controller decisions and qualified review before Gate B. Discovery interviews need their own notice.
- The technical design found no recorded PRD approval in `review/tool-library.json` when it was written. Assumption: these stories stay Draft until the review gate confirms the exact bytes. This backlog does not authorise a build, which requires Gate A.
