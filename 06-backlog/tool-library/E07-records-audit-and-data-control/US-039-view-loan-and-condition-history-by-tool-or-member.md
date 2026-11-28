---
id: US-039
title: View loan and condition history by tool or member
epic: E07
traces_to: [BR-019, NFR-002, NFR-010]
depends_on: [US-003, US-005, US-008, US-023, US-024, US-025, US-028]
components: [WebClient, ApiService, IdentityAccess, RecordsDataControl, PrimaryDatabase, Localisation, "GET /members/{id}/history", "GET /tools/{id}/history", Member, Tool, Loan, LoanRenewal, ConditionRecord]
priority: Must
estimate: M
status: Draft
---

# US-039: View loan and condition history by tool or member

**As a** coordinator, **I want** to view basic loan and condition history by tool or member, **so that** I can check facts without automated judgements.

## Acceptance Criteria
- [ ] Given a signed-in coordinator who has passed MFA and a tool with past and open loans, when they open the tool's history, then they see each loan's borrower, time out, original and current due dates, renewals and return time, plus the recorded check-out and check-in conditions with their times and recorders.
- [ ] Given a member with loans, when the coordinator opens that member's history, then only that member's loan and condition records at this lending point are listed, in cursor-paged results.
- [ ] Given any history view, when it is displayed, then it shows recorded facts only, with no score, ranking, fault finding, penalty or ban, and it labels backdated, exception, lost and missing-condition records as such without filling in missing values.
- [ ] Given a volunteer, when they request tool history, then they see the tool's condition history and borrower identity only where their role allows it (assumption: open loans only). When they request another member's history, the server refuses it and returns no records.
- [ ] Given a member, or a vendor support account without an active grant, when they request tool history or another person's history, then the server returns no records, using 404 for a resource that is not visible to them.
- [ ] Given a tool or member with no loans, or one whose personal data has been anonymised, when history is opened, then an empty state or non-identifying loan facts are shown without an error.

## Technical Notes
- `RecordsDataControl` serves `GET /members/{id}/history` (own member or coordinator) and `GET /tools/{id}/history` (volunteer or coordinator, borrower identity limited by role). This story delivers the coordinator view and the staff role filtering. US-040 delivers the member's own view.
- Reads `Loan`, `LoanRenewal`, `ConditionRecord`, `Member` and `Tool`. It changes no records.
- Use separate response models per role. Check authorisation through the single deny-by-default policy module. Send `Cache-Control: no-store`.
- Default page size is 25 and the maximum is 100. Composite indexes on `(member_id, checked_out_at)` and `(tool_id, checked_out_at)` are added only if query plans need them.
- Vendor support access under a grant belongs to US-055.

## Tasks
- [ ] Add the history queries and role-specific response models in `RecordsDataControl`, with cursor pagination.
- [ ] Expose both history endpoints in `ApiService` with policy checks, 404 for non-visible resources and `no-store`.
- [ ] Add role-matrix and identity-leakage tests for both endpoints, covering anonymised, exception, lost and backdated records using seeded data.
- [ ] Build the tool and member history views in `WebClient`, with `es` and `ca` message keys, text status labels that do not rely on colour, and empty states.
- [ ] Check query plans on the test data volume and add the history indexes if needed.

## Open Questions
- Assumption: a volunteer sees borrower identity only on a tool's open loan. The PRD allows volunteers "active loans, reservations and tool condition history" but does not say whether past borrower names are hidden, or how free-text condition notes that name a person are treated.
- Assumption: this view covers loans, renewals, returns, loss outcomes and condition records. Reservations, acknowledgements, safety reports and richer filtering (BR-020) are not included.
- Assumption: records are listed newest first.
- Assumption: viewing history does not create an `AuditEvent` for a coordinator or volunteer. Access under a vendor support grant is audited in US-055.
