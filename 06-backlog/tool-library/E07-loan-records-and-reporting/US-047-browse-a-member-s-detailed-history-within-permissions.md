---
id: US-047
title: Browse a member's detailed history within permissions
epic: E07
traces_to: [BR-022, NFR-002]
depends_on: [US-005, US-028, US-043, US-044]
components: [Web Client, API Application, Records Module, Identity Module, Audit Module, Localisation Module, /api/records, Member, Loan, ConditionRecord, Acknowledgement, CorrectionOrDispute, AuditEvent]
creates: []
priority: Could
estimate: M
status: Draft
---

# US-047: Browse a member's detailed history within permissions

**As a** volunteer authorised to view records, **I want** to browse a member's detailed history within my permissions, **so that** I can answer a specific question about their loans.

## Acceptance Criteria
- [ ] Given I have `view_records` and a member whose data may be shown, when I open their history, then I see their loans in time order with source, times, condition, acknowledgement details where recorded, and any corrections or disputes.
- [ ] Given a backdated loan with no acknowledgement, when I view it, then the acknowledgement is shown as missing and none is inferred.
- [ ] Given a member's history, when it is displayed, then it shows no score, ranking, automated judgement or other member's identity.
- [ ] Given I lack `view_records`, or my permission has been removed, when I request the history, then the server refuses it and logs the attempt.
- [ ] Given a member whose record is blocked or erased, when anyone opens history through this view, then their history and identity are not exposed.

## Technical Notes
- This extends `GET /api/records?member_id=` in the Records Module.
- The Identity Module checks permissions on the server on every request. Shared query functions enforce privacy state.
- `Acknowledgement` and `ConditionRecord` are immutable. Corrections come from `CorrectionOrDispute`.
- Member self-service history belongs to US-057 and US-058. Data access exports belong to US-053.

## Tasks
- [ ] Add the paginated member timeline query with acknowledgements, corrections and privacy filtering (Records Module, Member, Loan, ConditionRecord, Acknowledgement, CorrectionOrDispute).
- [ ] Extend the member history response and enforce permissions with refusal logging (API Application, Identity Module, Audit Module, /api/records, AuditEvent).
- [ ] Build the member history screen in both languages (Web Client, Localisation Module).
- [ ] Add tests for the role matrix, removed permissions, privacy states, missing acknowledgements and other-member data (Records Module, /api/records).

## Open Questions
- Could stories are not funded or scheduled.
- "Within my permissions" has no levels beyond `view_records`. Assumption: it grants the same history access for every member, subject to privacy state.
- Which events appear is not defined. Assumption: reservations, safety reports and warnings are excluded.
- Which purposes may read `restricted` records is not defined. Assumption: withhold them from this view until the controller decides.
- Whether a volunteer must record why they opened a member's history, and whether successful views are audited, is not settled.
