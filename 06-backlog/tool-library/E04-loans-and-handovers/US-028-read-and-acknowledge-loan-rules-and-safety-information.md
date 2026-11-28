---
id: US-028
title: Read and acknowledge loan rules and safety information
epic: E04
traces_to: [BR-009, NFR-005, NFR-015]
depends_on: [US-001, US-002, US-005, US-006, US-007, US-009, US-027, US-066]
components: [Web Client, Loan Text Module, Localisation Module, Audit Module, /api/acknowledgements, /api/loan-texts, /api/tools/{id}, /api/privacy-notice, Acknowledgement, LoanTextVersion, ToolSafetyVersion, Member, Tool]
creates: [/api/acknowledgements, Acknowledgement]
priority: Must
estimate: L
status: Draft
---

# US-028: Read and acknowledge loan rules and safety information

**As a** member, **I want** to read the loan rules and safety information and record my acknowledgement before a loan, **so that** what I was shown is on record.

## Acceptance Criteria
- [ ] Given a signed-in member and a tool with complete safety text, when they open the acknowledgement step in Spanish or Catalan, then the current loan rules, general safety text and that tool's safety instructions and warnings (or the explicit no-specific-warning statement) are shown in that language.
- [ ] Given the member has been shown the texts, when they explicitly confirm, then one record stores member, tool, the exact text and safety version IDs, language, capture method, who captured it, event time and entry time, with an audit event. Nothing is preselected, and the wording is not a waiver or release from liability.
- [ ] Given a borrower using a volunteer's device or needing assistance, including one without a sign-in account, when the volunteer captures the acknowledgement, then the borrower is shown the texts, the record names the volunteer and shows the method (`volunteer_device` or `assisted`), and the privacy notice is shown or read to the borrower.
- [ ] Given any shown text or safety version stops being current before submission, when the acknowledgement is submitted, then it is refused as `acknowledgement_stale`, nothing is recorded, and the current text must be read and acknowledged again.
- [ ] Given a member trying to acknowledge for, or read the acknowledgements of, another person, when the request reaches the server, then it is refused and no data about that person is returned.
- [ ] Given a save that fails or times out, when the response is not confirmed, then no success message is shown, and a retry with the same `Idempotency-Key` creates no more than one acknowledgement.

## Technical Notes
- **`/api/acknowledgements`:** `POST` takes `tool_id`, `member_id`, `text_version_ids`, `safety_version_id`, `language` and `capture_method`. `GET` filters by `tool_id` and `member_id`. Access is for the borrower (own records) or an assisting volunteer. State changes need CSRF and `Idempotency-Key`.
- **Loan Text Module:** validates every ID in `text_version_ids` (the array has no per-element foreign key), checks that the versions match the language and are current, and checks that `safety_version_id` is the tool's current version.
- **Server-set values:** `captured_by`, `occurred_at` for live capture and `entered_at`.
- **`Acknowledgement`:** the application role cannot update or delete it. The `paper` capture method is for backdated entry (US-064).
- **Texts:** read from `/api/loan-texts` and `/api/tools/{id}`. `/api/privacy-notice` is linked on the screen.
- **Check-out:** matching, currency and single use are enforced again by check-out (US-030).

## Tasks
- [ ] Add the `Acknowledgement` migration, constraints and role grants.
- [ ] Add validation and creation to the Loan Text Module, covering version currency, language, borrower ownership and an Audit Module event.
- [ ] Add `GET` and `POST /api/acknowledgements` with role and ownership checks, CSRF and idempotency.
- [ ] Build the Web Client member flow on their own phone: read the texts, confirm, and handle stale-text and unconfirmed-save states.
- [ ] Build the Web Client assisted flow for a volunteer's device, with the capture method and privacy notice step.
- [ ] Add Spanish and Catalan strings through the Localisation Module and check accessibility with long text, zoom and a screen reader.
- [ ] Add tests for the role matrix, another member's data, stale versions, immutability and retries.

## Open Questions
- It is not settled whether assisted acknowledgement is legally acceptable, or whether members without sign-in accounts may have records. Assumption: both are allowed for development with made-up data. Qualified review is required before real loans.
- The difference between `volunteer_device` and `assisted` is not defined. Assumption: `volunteer_device` means the borrower reads and confirms personally on the volunteer's device. `assisted` means the volunteer helps, for example by reading aloud or recording the confirmation.
- The PRD does not say how a member on their own phone starts the step for a particular tool, or how long an unused acknowledgement stays usable. Assumption: they open it from the tool page, and it stays usable while unused and its versions are current.
- The design does not say which text kinds `text_version_ids` must contain. Assumption: current `loan_rules` and `general_safety`. The privacy notice is shown but is not part of the acknowledgement.
- The PRD flow says "tool or loan". Assumption: the design's model applies, so it is linked to a tool when captured and to the loan at check-out.
- Assumption: US-007 creates `ToolSafetyVersion`, and US-009 provides the safety information view that this flow reuses.
- Whether NFR-013's 30 s includes reading and acknowledging is undefined and must be settled before baselines are taken.
- The retention period for acknowledgements is undecided.
