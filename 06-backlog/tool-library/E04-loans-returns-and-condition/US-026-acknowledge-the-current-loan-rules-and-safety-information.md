---
id: US-026
title: Acknowledge the current loan rules and safety information
epic: E04
traces_to: [BR-022, BR-008]
depends_on: [US-002, US-003, US-005, US-007, US-008, US-012, US-014, US-017]
components: [Lending, Catalogue, MemberPrivacy, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, POST /acknowledgements, GET /text-versions, GET /members, GET /tools, "GET /tools/{id}", Account, Member, Tool, LendingPoint, Loan, TextVersion, TextTranslation, Acknowledgement, AuditEvent]
creates: [Lending, POST /acknowledgements, Acknowledgement]
priority: Must
estimate: L
status: Draft
---

# US-026: Acknowledge the current loan rules and safety information

**As a** member, **I want** to acknowledge the current loan rules and safety information, **so that** there is a record of the version I was shown.

## Acceptance Criteria
- [ ] Given a signed-in member and a tool with current loan rules and safety text, when they view each in their chosen language and actively acknowledge it, then a record is saved for each text version with member, account, tool, time, version, language and method `self`, together with an audit event. Nothing is preselected, it is not presented as a liability waiver, and it is not bundled with the privacy notice.
- [ ] Given an assisted member who is present, when a volunteer or coordinator shows or reads the text, or uses signed paper, and records it, then the method (`volunteer_screen`, `read_aloud` or `signed_paper`), `member_present` and the staff witness are saved. Without confirmation that the member is present, it is refused.
- [ ] Given a text version that is no longer current, does not match the tool or kind, or has no translation in the chosen language, when an acknowledgement is submitted, then nothing is saved. The reason is shown and the current text is offered.
- [ ] Given a newly published version, when the acknowledgement check runs, then acknowledgements of earlier versions do not satisfy it. Earlier records stay unchanged and still point to the text that was shown.
- [ ] Given a tool with no published safety text, when its acknowledgement screen opens, then "Safety information not provided" is shown, never "no risks", and no safety acknowledgement is recorded. Loan rules can still be acknowledged.
- [ ] Given a member session naming another member or claiming an assisted method, when it is submitted, then it is refused and nothing is saved. A failed save keeps the screen state and shows "Not saved".

## Technical Notes
- Endpoint: `POST /api/v1/acknowledgements` with the `AckCreate` schema (`member_id`, `tool_id`, `loan_id`, `text_version_id`, `language`, `method`, `member_present`). Each record covers one text version.
- Texts are read through `GET /text-versions` (`loan_rules` and `safety`) and the tool view from US-014.
- The server sets the account, witness and time. Members can act only for their own member record.
- `Lending` exposes an interface that returns missing acknowledgements for a member and tool, and links records to a loan at check-out. US-023 and US-024 use it.
- `Acknowledgement.loan_id` references `Loan` from US-017 and is empty until check-out.
- The record and its `AuditEvent` commit together.

## Tasks
- [ ] Add the `Acknowledgement` migration in `PrimaryDatabase`, with the foreign keys and method checks from the design.
- [ ] Set up the `Lending` module with the acknowledgement record, current-version check and loan-linking interface.
- [ ] Add `POST /acknowledgements` in `ApiService` with ownership, witness and presence rules from `IdentityAccess`, CSRF and `AuditEvent`.
- [ ] Build the member acknowledgement flow in `WebClient`, with current texts, the missing-safety-text state and `Localisation` keys.
- [ ] Build the assisted acknowledgement flow in `WebClient`: member selection, method, presence confirmation and a member-readable view.
- [ ] Add tests for `Lending` and `POST /acknowledgements`: role matrix, stale and mismatched versions, missing translations and new publication.

## Open Questions
- Assumption: as the first story in build order that needs it, this one creates the `Lending` module. It is built before US-023.
- US-014 provides `POST /text-versions` but builds only the safety editor. A screen or documented procedure for publishing `loan_rules` still needs an owner and story before the first loan.
- Assumption: check-out is refused if no loan rules have been published. The design does not cover this case.
- Whether an acknowledgement can be reused for a later loan is not settled. Assumption: one for the same member, tool and current versions counts until it is linked to a loan; each new loan then needs a new one, including for loan rules. No time limit applies.
- `POST /acknowledgements` has no `Idempotency-Key` in the design. Assumption: the server returns the existing unlinked record for the same member, tool, version, language and method, so a retry creates no duplicate.
- Qualified review must decide how acknowledgement is recorded for assisted members and what legal weight it has.
- Assumption: `signed_paper` records only the method here. Attaching the document is US-027.
- Safety text in only one language must be resolved before it is shown in another. The site's required languages are still to be confirmed.
