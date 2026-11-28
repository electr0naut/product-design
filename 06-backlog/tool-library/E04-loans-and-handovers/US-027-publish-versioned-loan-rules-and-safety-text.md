---
id: US-027
title: Publish versioned loan rules and safety text
epic: E04
traces_to: [BR-009, NFR-005, NFR-015]
depends_on: [US-001, US-003, US-006, US-066]
components: [Web Client, Loan Text Module, Localisation Module, Audit Module, /api/loan-texts, LoanTextVersion]
creates: [/api/loan-texts]
priority: Must
estimate: M
status: Draft
---

# US-027: Publish versioned loan rules and safety text

**As a** lending-point administrator, **I want** to publish versioned loan rules and safety text in each pilot language, **so that** every acknowledgement points to the exact text shown.

## Acceptance Criteria
- [ ] Given an MFA-verified administrator with Spanish and Catalan content for loan rules or general safety text, when they publish, then both language versions are saved together under one new version number, with publisher and time, and become current.
- [ ] Given content that is missing or blank in either language, when the administrator tries to publish, then nothing is published, the invalid field is identified and the entered text is kept.
- [ ] Given a published version, when a change is needed, then a new version is published and the earlier version stays unchanged and retrievable by its ID. The application database role cannot update or delete it.
- [ ] Given a successful publication, when it is saved, then an attributable, timestamped audit event is committed in the same transaction.
- [ ] Given a volunteer, a member or an administrator without a verified second factor, when they try to publish, then the server refuses and no version is created. Any fully signed-in user can still read the current text in `es` or `ca`.
- [ ] Given a publish request that times out and is retried with the same `Idempotency-Key`, when the server receives it again, then only one version exists. Reusing the key with different content returns `409`.

## Technical Notes
- **`/api/loan-texts`:** `GET` with `lang` (signed in); `POST` takes `kind`, `content_es` and `content_ca` (Adm+MFA, CSRF token and `Idempotency-Key`).
- **`LoanTextVersion`:** `kind`, `language`, `number`, `content`, `published_by`, `published_at`; unique on (`kind`, `language`, `number`). Spanish and Catalan publish with one number.
- **Kinds in scope:** `loan_rules` and `general_safety`. Tool-specific safety text is held in `ToolSafetyVersion` and is maintained through the catalogue.
- **Audit Module:** records the publication.
- **Immutability:** enforced by database role grants set in migrations.
- **Content rule:** acknowledgement-related wording must never read as a waiver or release from liability.

## Tasks
- [ ] Extend the Loan Text Module to publish paired `es` and `ca` `LoanTextVersion` rows atomically for `loan_rules` and `general_safety`, with safe version numbering under concurrent requests.
- [ ] Add `GET` and `POST /api/loan-texts` with role and MFA checks, CSRF, idempotency, validation and a current-version response that includes version IDs.
- [ ] Verify or add the migration grants that stop the application role updating or deleting `LoanTextVersion`.
- [ ] Record publication through the Audit Module in the same transaction.
- [ ] Build the Web Client publishing screen with both languages, a preview and Localisation Module strings.
- [ ] Add tests for permissions, missing languages, immutability, idempotent retries and concurrent publication.

## Open Questions
- Assumption: US-006 creates the Loan Text Module and `LoanTextVersion` for the privacy notice. This story adds loan rules, general safety text and `/api/loan-texts`. If US-006 also creates `/api/loan-texts`, ownership must move there.
- It is not settled whether publishing the privacy notice through this endpoint belongs to this story or US-006. Assumption: US-006.
- The PRD does not say whether `general_safety` is mandatory in addition to loan rules and tool-specific safety text. Assumption: current versions of both `loan_rules` and `general_safety` must exist before any acknowledgement or check-out.
- Assumption: a version takes effect as soon as it is published. Drafts and scheduled publication are not included.
- The pilot languages depend on the city choice. Spanish and Catalan are assumed.
- Approving and translating the wording, including legal review (T-08), is outside the software. The product cannot check that the two languages have equivalent meaning.
