---
id: US-058
title: See my loan history
epic: E08
traces_to: [BR-020, NFR-002]
depends_on: [US-002, US-029, US-030, US-031, US-044, US-054, US-057, US-066]
components: [Privacy Operations Module, Privacy API, /api/me/history, Records Module, Loan, ConditionRecord, CorrectionOrDispute, Tool, Localisation Module, Web Client]
creates: []
priority: Should
estimate: M
status: Draft
---

# US-058: See my loan history

**As a** member, **I want** to see my loan history, **so that** I can check what is recorded about me.

## Acceptance Criteria
- [ ] Given I am signed in as a member, when I open my history, then I see my retained open and returned loans with tool, source, check-out time, due date, return time and recorded condition at each stage.
- [ ] Given a loan record has been corrected, when I view it, then I can tell the current value from the original.
- [ ] Given a loan is open, or a condition is `not_recorded`, when I view it, then it is shown that way and no return time or "no issue" result is invented.
- [ ] Given I try to access another member's loan, when the server handles the request, then nothing about it is returned. My own records never show another member's or a volunteer's identity.
- [ ] Given my privacy state does not allow this use, or a record is no longer retained, when I view my history, then that data is not returned.

## Technical Notes
- Extends `GET /api/me/history` from US-057 with loans. Ownership comes from the session.
- Current and original values come from Loan and CorrectionOrDispute, following the Records Module behaviour from US-044.
- Reads use the shared privacy-state query functions. Times are shown in the lending point's time zone.

## Tasks
- [ ] Extend `/api/me/history` in the Privacy Operations Module with a member-safe loan and condition schema, with pagination.
- [ ] Add correction and original values through the Records Module, leaving out staff identities and internal notes that are not approved for members.
- [ ] Add the Web Client loan history view for phones, with Localisation Module text in Spanish and Catalan.
- [ ] Add tests for ownership, third-party exclusion, corrections, open loans, missing conditions and privacy states.

## Open Questions
- The controller must decide whether members see free-text condition notes, return notes (such as who returned the tool) and decision reasons, since these may name other people. Assumption: free text is withheld unless it is approved for member view.
- Assumption: a member's view of their safety reports and acknowledgements is not part of this story. They remain available through an access request (US-053).
- Assumption: loans that retention has blocked are not shown.
