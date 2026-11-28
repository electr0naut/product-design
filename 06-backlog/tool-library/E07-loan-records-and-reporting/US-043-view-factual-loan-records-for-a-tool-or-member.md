---
id: US-043
title: View factual loan records for a tool or member
epic: E07
traces_to: [BR-012, NFR-002]
depends_on: [US-001, US-005, US-007, US-029, US-030, US-031]
components: [Web Client, API Application, Records Module, Identity Module, Audit Module, Localisation Module, /api/records, Loan, ConditionRecord, Member, Tool, UserAccount, AuditEvent]
creates: [Records Module, /api/records]
priority: Must
estimate: M
status: Draft
---

# US-043: View factual loan records for a tool or member

**As a** volunteer authorised to view records, **I want** to view factual loan records for a tool or member, **so that** I can see source, times and condition.

## Acceptance Criteria
- [ ] Given I am an administrator or a volunteer with `view_records`, when I open the records for one tool or one member, then each loan shows its source (reservation or walk-in), check-out time, due date, return time, and the condition and any note at check-out and check-in, with no score, ranking or judgement about the member.
- [ ] Given a loan that is still open, backdated or missing a condition result, when it is shown, then the return is shown as not recorded, a backdated loan shows both event and entry times, and a `not_recorded` condition is never shown as "no issue".
- [ ] Given I am a member, or a volunteer without `view_records`, when I request records through the screen or directly from `/api/records`, then the server refuses the request, returns no record data and logs the refused attempt.
- [ ] Given a person whose record is blocked or erased, when I open a tool's or member's records, then no identifying data or identifying free text about that person is returned.
- [ ] Given a request with both `tool_id` and `member_id`, or with neither, when it reaches `/api/records`, then it is rejected with a problem response and no records are returned.
- [ ] Given more than 50 matching loans, when I page through them, then the results use cursor pagination of 50 by default and at most 100, and each response uses `Cache-Control: no-store`.

## Technical Notes
- The Records Module serves `GET /api/records`, which takes exactly one of `tool_id` or `member_id`.
- It reads `Loan` (`source`, `checked_out_at`, `checkout_entered_at`, `due_date`, `returned_at`, `return_entered_at`, `backdated`), `ConditionRecord`, `Tool` and `Member`.
- The Identity Module enforces `view_records` on the server and denies by default. Administrator sessions must be MFA-verified.
- Privacy states (`normal`, `restricted`, `blocked`, and `erased` in the data model) are applied through shared query functions. The Records Module must declare which purposes may read non-normal records.
- Refused access is recorded as an `AuditEvent` with minimal personal data. Logs contain route templates, not query strings.
- History filters and the detailed history views belong to US-046 to US-048. Showing corrections belongs to US-044.

## Tasks
- [ ] Add the Records Module query for loans and conditions by tool or member, with cursor pagination and shared privacy-state filtering (Records Module, Loan, ConditionRecord, Member, Tool).
- [ ] Add `GET /api/records` with parameter validation, role-specific response schemas and `no-store` caching (API Application, /api/records).
- [ ] Enforce `view_records` and record refused attempts (Identity Module, Audit Module, UserAccount, AuditEvent).
- [ ] Build the phone-first records view, opened from a tool or a member, with Spanish and Catalan text (Web Client, Localisation Module).
- [ ] Add integration tests for the role matrix, privacy states, invalid parameters, pagination and access with another installation's cookie (Records Module, /api/records).

## Open Questions
- Which volunteers receive `view_records` is not settled (PRD §10).
- Assumption: US-001 provides roles, explicit permissions and the shared `AuditEvent` table. The PRD map does not say which story provides the way to grant `view_records` through `/api/users/{id}/access`. It must exist before volunteers can use this story.
- Which purposes may read `restricted` records is not defined. Assumption: until the controller decides, identifying data for restricted people is also withheld.
- Assumption: for a blocked or erased person, a tool's loan row stays visible with its dates and condition, the person is replaced by a neutral placeholder and the free-text notes are withheld. The controller's decision may require hiding the whole row.
- The design does not say whether successful views of records must be audited. Assumption: only refused attempts are logged for this story.
- The response contract for `/api/records` is a generic object in the OpenAPI baseline and must be detailed before this story is built.
