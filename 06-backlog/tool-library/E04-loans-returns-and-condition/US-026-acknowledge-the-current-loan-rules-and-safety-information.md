---
id: US-026
title: Acknowledge the current loan rules and safety information
epic: E04
traces_to: [BR-022, BR-008]
depends_on: [US-002, US-005, US-007, US-014]
components: [WebClient, ApiService, Lending, Catalogue, Localisation, PrimaryDatabase, GET /api/v1/text-versions, POST /api/v1/text-versions, POST /api/v1/acknowledgements, TextVersion, TextTranslation, Acknowledgement, Member, Tool, LendingPoint, AuditEvent]
priority: Must
estimate: L
status: Draft
---

# US-026: Acknowledge the current loan rules and safety information

**As a** member, **I want** to acknowledge the current loan rules and safety information, **so that** there is a record of the version I was shown.

## Acceptance Criteria
- [ ] Given a signed-in member viewing a tool's current loan rules and published safety text, when they actively acknowledge them, then each text version gets a record with member, account, tool, time, text version, language and method `self`.
- [ ] Given an assisted member who is present, when a volunteer records an acknowledgement as shown on the volunteer's screen, read aloud or signed on paper, then the record includes that method, the volunteer as witness and the other required details. No member account is needed.
- [ ] Given a witnessed request without confirmation that the member is present, a member acting for someone else, or `self` used on another person's behalf, when it is submitted, then it is refused and no acknowledgement is saved.
- [ ] Given a member acknowledged an earlier version, when a new version of the loan rules or the tool's safety text is published, then the old record is unchanged, and check-out readiness reports that the new version still needs acknowledgement.
- [ ] Given a tool with no safety text, when the acknowledgement screen opens, then it shows "Safety information not provided" and never "no risks", and no safety-text acknowledgement is invented. A text version missing a language the site requires cannot be published.
- [ ] Given the acknowledgement screen, when it is shown, then nothing is preselected. The wording does not present the action as a liability waiver or as consent to the privacy notice.

## Technical Notes
- `POST /api/v1/acknowledgements` takes `AckCreate`: `member_id`, `tool_id`, `text_version_id`, `language`, `method`, `member_present` and optional `loan_id`. Members may act only for themselves. Volunteers and coordinators record witnessed acknowledgements.
- The service must enforce `member_present` for witnessed methods, because the schema does not require it.
- `GET` and `POST /api/v1/text-versions` handle `loan_rules` and `safety` text. Only coordinators publish loan rules. Published versions are immutable.
- `Lending` provides a check of the required current versions for check-out (US-023, US-024). Those stories enforce it and link `Acknowledgement.loan_id` at check-out.
- Text comes from the lending organisation. Spanish and Catalan interface strings are held in `Localisation`.

## Tasks
- [ ] Add the `Acknowledgement` migration and model in `Lending`.
- [ ] Add or extend publishing and retrieval of `loan_rules` versions through `GET` and `POST /api/v1/text-versions`, reusing `TextVersion` and `TextTranslation`, with immutability and required-language checks.
- [ ] Implement `POST /api/v1/acknowledgements` with ownership, witness, presence, version and tool checks, plus audit events.
- [ ] Add the `Lending` check that returns which current versions still need acknowledgement for a member and tool, with tests for new and missing versions.
- [ ] Build the `WebClient` member and assisted acknowledgement screens, with `Localisation` strings, missing-safety wording and accessible controls.
- [ ] Add `WebClient` publishing for coordinator loan rules.
- [ ] Add API tests for the role matrix, acting for another member and immutable earlier records.

## Open Questions
- Assumption: requiring acknowledgement of the current version before check-out is adopted (PRD-proposed) but still needs confirmation.
- Assumption: it is not settled whether an acknowledgement can be reused for a later loan of the same tool. The model holds one `loan_id` per record, so one new acknowledgement per loan may be needed. Decide this before US-023 enforces the check. It also affects handover time.
- Assumption: `tool_id` is required on every record, so loan rules are acknowledged per tool even though their text is not tool-specific.
- Assumption: the API has no endpoint to read acknowledgement status or list records. The volunteer screen, member view and US-027 need an agreed way to get this and the record ID.
- Assumption: the handling of an acknowledgement submitted for a version that has just been replaced is not settled. It must never satisfy the current-version check.
- Assumption: the languages required for publishing, who writes, translates and approves the text, and whether missing safety text blocks lending are still undecided. The last setting has no default and must be chosen before Gate C.
- Assumption: counsel has not confirmed that these methods and records are sufficient, including `signed_paper` before any document is attached (US-027).
- Assumption: no listed story clearly owns publishing loan rules, so it is included here. If US-007 or US-014 does not provide the shared publishing support, this story becomes XL. Split text publishing from acknowledgement capture.
